import type {
  CommunityCommentInsert,
  CommunityCommentRow,
  CommunityCommentUpdate,
  CommunityPostInsert,
  CommunityPostListOptions,
  CommunityPostRow,
  CommunityPostUpdate,
  Toan1Repository,
} from '../types.js';
import { escapeSqlLike } from './sql.js';

function normalizeCommunityPostRow(row: CommunityPostRow): CommunityPostRow {
  return {
    ...row,
    is_pinned: Number(row.is_pinned),
    is_locked: Number(row.is_locked),
    is_solved: Number(row.is_solved),
    upvote_count: Number(row.upvote_count),
    comment_count: Number(row.comment_count),
    view_count: Number(row.view_count),
  };
}

function normalizeCommunityCommentRow(row: CommunityCommentRow): CommunityCommentRow {
  return {
    ...row,
    is_spoiler: Number(row.is_spoiler),
    is_accepted: Number(row.is_accepted),
    upvote_count: Number(row.upvote_count),
  };
}

export function createCommunityRepository(
  db: D1Database,
): Pick<
  Toan1Repository,
  | 'listCommunityPosts'
  | 'getCommunityPostBySlugOrId'
  | 'incrementCommunityPostViewCount'
  | 'insertCommunityPost'
  | 'updateCommunityPost'
  | 'deleteCommunityPost'
  | 'toggleCommunityPostVote'
  | 'listCommunityComments'
  | 'getCommunityCommentById'
  | 'insertCommunityComment'
  | 'updateCommunityComment'
  | 'deleteCommunityComment'
  | 'toggleCommunityCommentVote'
  | 'setCommunityAcceptedComment'
> {
  return {
    async listCommunityPosts(options: CommunityPostListOptions) {
      const clauses: string[] = [];
      const params: unknown[] = [];

      if (options.postType) {
        clauses.push('post_type = ?');
        params.push(options.postType);
      }
      if (options.grade) {
        clauses.push('grade = ?');
        params.push(options.grade);
      }
      if (options.authorRole === 'staff') {
        clauses.push(`author_role IN ('admin', 'teacher')`);
      } else if (options.authorRole) {
        clauses.push('author_role = ?');
        params.push(options.authorRole);
      }
      if (options.solved !== undefined) {
        clauses.push('is_solved = ?');
        params.push(options.solved ? 1 : 0);
      }
      if (options.tag) {
        clauses.push(`LOWER(tags_json) LIKE ? ESCAPE '\\'`);
        params.push(`%"${escapeSqlLike(options.tag.toLowerCase())}"%`);
      }
      if (options.search) {
        const pattern = `%${escapeSqlLike(options.search.toLowerCase())}%`;
        clauses.push(
          `(LOWER(title) LIKE ? ESCAPE '\\' OR LOWER(body_md) LIKE ? ESCAPE '\\' OR LOWER(topic) LIKE ? ESCAPE '\\')`,
        );
        params.push(pattern, pattern, pattern);
      }
      if (options.contextType) {
        clauses.push('context_type = ?');
        params.push(options.contextType);
      }
      if (options.contextRef) {
        clauses.push('context_ref = ?');
        params.push(options.contextRef);
      }

      const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
      const orderBy =
        options.sort === 'top'
          ? 'is_pinned DESC, upvote_count DESC, created_at DESC'
          : options.sort === 'discussed'
            ? 'is_pinned DESC, comment_count DESC, created_at DESC'
            : 'is_pinned DESC, created_at DESC';

      const countRow = await db
        .prepare(`SELECT COUNT(*) AS total FROM community_posts ${whereSql}`)
        .bind(...params)
        .first<{ total: number }>();
      const total = Number(countRow?.total ?? 0);

      const offset = (options.page - 1) * options.pageSize;
      const { results } = await db
        .prepare(`SELECT * FROM community_posts ${whereSql} ORDER BY ${orderBy} LIMIT ? OFFSET ?`)
        .bind(...params, options.pageSize, offset)
        .all<CommunityPostRow>();
      const rows = results.map(normalizeCommunityPostRow);

      let upvotedPostIds: string[] = [];
      if (options.viewerUserId && rows.length > 0) {
        const placeholders = rows.map(() => '?').join(', ');
        const votesRes = await db
          .prepare(
            `SELECT post_id FROM community_post_votes WHERE user_id = ? AND post_id IN (${placeholders})`,
          )
          .bind(options.viewerUserId, ...rows.map((r) => r.id))
          .all<{ post_id: string }>();
        upvotedPostIds = votesRes.results.map((v) => v.post_id);
      }

      return { rows, total, upvotedPostIds };
    },

    async getCommunityPostBySlugOrId(slugOrId: string, viewerUserId?: string | null) {
      const row = await db
        .prepare(`SELECT * FROM community_posts WHERE slug = ? OR id = ? LIMIT 1`)
        .bind(slugOrId, slugOrId)
        .first<CommunityPostRow>();
      if (!row) return null;

      let viewerUpvoted = false;
      if (viewerUserId) {
        const vote = await db
          .prepare(
            `SELECT 1 AS hit FROM community_post_votes WHERE post_id = ? AND user_id = ? LIMIT 1`,
          )
          .bind(row.id, viewerUserId)
          .first<{ hit: number }>();
        viewerUpvoted = Boolean(vote);
      }
      return { row: normalizeCommunityPostRow(row), viewerUpvoted };
    },

    async incrementCommunityPostViewCount(id: string) {
      await db
        .prepare(`UPDATE community_posts SET view_count = view_count + 1 WHERE id = ?`)
        .bind(id)
        .run();
    },

    async insertCommunityPost(post: CommunityPostInsert): Promise<CommunityPostRow> {
      const now = new Date().toISOString();
      await db
        .prepare(
          `INSERT INTO community_posts (
             id, slug, post_type, title, body_md, hint_md, solution_md, grade, topic,
             difficulty, tags_json, image_url, context_type, context_ref, context_title,
             author_id, author_name, author_role, author_class, is_pinned, is_locked, is_solved,
             accepted_comment_id, upvote_count, comment_count, view_count, created_at, updated_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, NULL, 0, 0, 0, ?, ?)`,
        )
        .bind(
          post.id,
          post.slug,
          post.postType,
          post.title,
          post.bodyMd,
          post.hintMd,
          post.solutionMd,
          post.grade,
          post.topic,
          post.difficulty,
          post.tagsJson,
          post.imageUrl,
          post.contextType,
          post.contextRef,
          post.contextTitle,
          post.authorId,
          post.authorName,
          post.authorRole,
          post.authorClass,
          post.isPinned,
          now,
          now,
        )
        .run();

      return {
        id: post.id,
        slug: post.slug,
        post_type: post.postType,
        title: post.title,
        body_md: post.bodyMd,
        hint_md: post.hintMd,
        solution_md: post.solutionMd,
        grade: post.grade,
        topic: post.topic,
        difficulty: post.difficulty,
        tags_json: post.tagsJson,
        image_url: post.imageUrl,
        context_type: post.contextType,
        context_ref: post.contextRef,
        context_title: post.contextTitle,
        author_id: post.authorId,
        author_name: post.authorName,
        author_role: post.authorRole,
        author_class: post.authorClass,
        is_pinned: post.isPinned,
        is_locked: 0,
        is_solved: 0,
        accepted_comment_id: null,
        upvote_count: 0,
        comment_count: 0,
        view_count: 0,
        created_at: now,
        updated_at: now,
      };
    },

    async updateCommunityPost(id: string, patch: CommunityPostUpdate) {
      const existing = await this.getCommunityPostBySlugOrId(id);
      if (!existing) return null;
      const cur = existing.row;
      const now = new Date().toISOString();

      const next: CommunityPostRow = {
        ...cur,
        post_type: patch.postType ?? cur.post_type,
        title: patch.title ?? cur.title,
        body_md: patch.bodyMd ?? cur.body_md,
        hint_md: patch.hintMd ?? cur.hint_md,
        solution_md: patch.solutionMd ?? cur.solution_md,
        grade: patch.grade ?? cur.grade,
        topic: patch.topic ?? cur.topic,
        difficulty: patch.difficulty ?? cur.difficulty,
        tags_json: patch.tagsJson ?? cur.tags_json,
        image_url: patch.imageUrl !== undefined ? patch.imageUrl : cur.image_url,
        is_pinned: patch.isPinned ?? cur.is_pinned,
        is_locked: patch.isLocked ?? cur.is_locked,
        updated_at: now,
      };

      await db
        .prepare(
          `UPDATE community_posts
           SET post_type = ?, title = ?, body_md = ?, hint_md = ?, solution_md = ?,
               grade = ?, topic = ?, difficulty = ?, tags_json = ?, image_url = ?,
               is_pinned = ?, is_locked = ?, updated_at = ?
           WHERE id = ?`,
        )
        .bind(
          next.post_type,
          next.title,
          next.body_md,
          next.hint_md,
          next.solution_md,
          next.grade,
          next.topic,
          next.difficulty,
          next.tags_json,
          next.image_url,
          next.is_pinned,
          next.is_locked,
          now,
          id,
        )
        .run();

      return next;
    },

    async deleteCommunityPost(id: string) {
      const res = await db.prepare(`DELETE FROM community_posts WHERE id = ?`).bind(id).run();
      return Number(res.meta.changes ?? 0) > 0;
    },

    async toggleCommunityPostVote(postId: string, userId: string) {
      const post = await db
        .prepare(`SELECT id FROM community_posts WHERE id = ? LIMIT 1`)
        .bind(postId)
        .first<{ id: string }>();
      if (!post) return null;

      const existing = await db
        .prepare(
          `SELECT 1 AS hit FROM community_post_votes WHERE post_id = ? AND user_id = ? LIMIT 1`,
        )
        .bind(postId, userId)
        .first<{ hit: number }>();

      let upvoted: boolean;
      if (existing) {
        await db
          .prepare(`DELETE FROM community_post_votes WHERE post_id = ? AND user_id = ?`)
          .bind(postId, userId)
          .run();
        upvoted = false;
      } else {
        await db
          .prepare(
            `INSERT INTO community_post_votes (post_id, user_id, created_at) VALUES (?, ?, ?)`,
          )
          .bind(postId, userId, new Date().toISOString())
          .run();
        upvoted = true;
      }

      const countRow = await db
        .prepare(`SELECT COUNT(*) AS cnt FROM community_post_votes WHERE post_id = ?`)
        .bind(postId)
        .first<{ cnt: number }>();
      const upvoteCount = Number(countRow?.cnt ?? 0);
      await db
        .prepare(`UPDATE community_posts SET upvote_count = ? WHERE id = ?`)
        .bind(upvoteCount, postId)
        .run();

      return { upvoted, upvoteCount };
    },

    async listCommunityComments(postId: string, viewerUserId?: string | null) {
      const { results } = await db
        .prepare(`SELECT * FROM community_comments WHERE post_id = ? ORDER BY created_at ASC`)
        .bind(postId)
        .all<CommunityCommentRow>();
      const rows = results.map(normalizeCommunityCommentRow);

      let upvotedCommentIds: string[] = [];
      if (viewerUserId && rows.length > 0) {
        const placeholders = rows.map(() => '?').join(', ');
        const votesRes = await db
          .prepare(
            `SELECT comment_id FROM community_comment_votes WHERE user_id = ? AND comment_id IN (${placeholders})`,
          )
          .bind(viewerUserId, ...rows.map((r) => r.id))
          .all<{ comment_id: string }>();
        upvotedCommentIds = votesRes.results.map((v) => v.comment_id);
      }

      return { rows, upvotedCommentIds };
    },

    async getCommunityCommentById(id: string) {
      const row = await db
        .prepare(`SELECT * FROM community_comments WHERE id = ? LIMIT 1`)
        .bind(id)
        .first<CommunityCommentRow>();
      return row ? normalizeCommunityCommentRow(row) : null;
    },

    async insertCommunityComment(comment: CommunityCommentInsert): Promise<CommunityCommentRow> {
      const now = new Date().toISOString();
      await db
        .prepare(
          `INSERT INTO community_comments (
             id, post_id, parent_id, comment_type, body_md, image_url, is_spoiler, is_accepted,
             author_id, author_name, author_role, author_class, upvote_count, created_at, updated_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, 0, ?, ?)`,
        )
        .bind(
          comment.id,
          comment.postId,
          comment.parentId,
          comment.commentType,
          comment.bodyMd,
          comment.imageUrl,
          comment.isSpoiler,
          comment.authorId,
          comment.authorName,
          comment.authorRole,
          comment.authorClass,
          now,
          now,
        )
        .run();

      await db
        .prepare(
          `UPDATE community_posts
           SET comment_count = (SELECT COUNT(*) FROM community_comments WHERE post_id = ?),
               updated_at = ?
           WHERE id = ?`,
        )
        .bind(comment.postId, now, comment.postId)
        .run();

      return {
        id: comment.id,
        post_id: comment.postId,
        parent_id: comment.parentId,
        comment_type: comment.commentType,
        body_md: comment.bodyMd,
        image_url: comment.imageUrl,
        is_spoiler: comment.isSpoiler,
        is_accepted: 0,
        author_id: comment.authorId,
        author_name: comment.authorName,
        author_role: comment.authorRole,
        author_class: comment.authorClass,
        upvote_count: 0,
        created_at: now,
        updated_at: now,
      };
    },

    async updateCommunityComment(id: string, patch: CommunityCommentUpdate) {
      const cur = await this.getCommunityCommentById(id);
      if (!cur) return null;
      const now = new Date().toISOString();
      const next: CommunityCommentRow = {
        ...cur,
        comment_type: patch.commentType ?? cur.comment_type,
        body_md: patch.bodyMd ?? cur.body_md,
        image_url: patch.imageUrl !== undefined ? patch.imageUrl : cur.image_url,
        is_spoiler: patch.isSpoiler ?? cur.is_spoiler,
        updated_at: now,
      };

      await db
        .prepare(
          `UPDATE community_comments
           SET comment_type = ?, body_md = ?, image_url = ?, is_spoiler = ?, updated_at = ?
           WHERE id = ?`,
        )
        .bind(next.comment_type, next.body_md, next.image_url, next.is_spoiler, now, id)
        .run();

      return next;
    },

    async deleteCommunityComment(id: string) {
      const existing = await this.getCommunityCommentById(id);
      if (!existing) return { deleted: false, postId: null };

      const res = await db.prepare(`DELETE FROM community_comments WHERE id = ?`).bind(id).run();
      const deleted = Number(res.meta.changes ?? 0) > 0;
      if (deleted) {
        const postId = existing.post_id;
        await db
          .prepare(
            `UPDATE community_posts
             SET comment_count = (SELECT COUNT(*) FROM community_comments WHERE post_id = ?),
                 is_solved = CASE
                   WHEN accepted_comment_id IS NOT NULL AND NOT EXISTS (
                     SELECT 1 FROM community_comments WHERE id = community_posts.accepted_comment_id
                   ) THEN 0
                   ELSE is_solved
                 END,
                 accepted_comment_id = CASE
                   WHEN accepted_comment_id IS NOT NULL AND NOT EXISTS (
                     SELECT 1 FROM community_comments WHERE id = community_posts.accepted_comment_id
                   ) THEN NULL
                   ELSE accepted_comment_id
                 END
             WHERE id = ?`,
          )
          .bind(postId, postId)
          .run();
        return { deleted: true, postId };
      }
      return { deleted: false, postId: null };
    },

    async toggleCommunityCommentVote(commentId: string, userId: string) {
      const comment = await db
        .prepare(`SELECT id FROM community_comments WHERE id = ? LIMIT 1`)
        .bind(commentId)
        .first<{ id: string }>();
      if (!comment) return null;

      const existing = await db
        .prepare(
          `SELECT 1 AS hit FROM community_comment_votes WHERE comment_id = ? AND user_id = ? LIMIT 1`,
        )
        .bind(commentId, userId)
        .first<{ hit: number }>();

      let upvoted: boolean;
      if (existing) {
        await db
          .prepare(`DELETE FROM community_comment_votes WHERE comment_id = ? AND user_id = ?`)
          .bind(commentId, userId)
          .run();
        upvoted = false;
      } else {
        await db
          .prepare(
            `INSERT INTO community_comment_votes (comment_id, user_id, created_at) VALUES (?, ?, ?)`,
          )
          .bind(commentId, userId, new Date().toISOString())
          .run();
        upvoted = true;
      }

      const countRow = await db
        .prepare(`SELECT COUNT(*) AS cnt FROM community_comment_votes WHERE comment_id = ?`)
        .bind(commentId)
        .first<{ cnt: number }>();
      const upvoteCount = Number(countRow?.cnt ?? 0);
      await db
        .prepare(`UPDATE community_comments SET upvote_count = ? WHERE id = ?`)
        .bind(upvoteCount, commentId)
        .run();

      return { upvoted, upvoteCount };
    },

    async setCommunityAcceptedComment(postId: string, commentId: string | null) {
      const postRes = await this.getCommunityPostBySlugOrId(postId);
      if (!postRes) return { post: null, comment: null };

      await db
        .prepare(`UPDATE community_comments SET is_accepted = 0 WHERE post_id = ?`)
        .bind(postId)
        .run();

      let acceptedComment: CommunityCommentRow | null = null;
      if (commentId) {
        const target = await this.getCommunityCommentById(commentId);
        if (!target || target.post_id !== postId) {
          return { post: postRes.row, comment: null };
        }
        await db
          .prepare(`UPDATE community_comments SET is_accepted = 1 WHERE id = ?`)
          .bind(commentId)
          .run();
        acceptedComment = { ...target, is_accepted: 1 };
      }

      const now = new Date().toISOString();
      await db
        .prepare(
          `UPDATE community_posts
           SET accepted_comment_id = ?, is_solved = ?, updated_at = ?
           WHERE id = ?`,
        )
        .bind(commentId, commentId ? 1 : 0, now, postId)
        .run();

      const updatedPost: CommunityPostRow = {
        ...postRes.row,
        accepted_comment_id: commentId,
        is_solved: commentId ? 1 : 0,
        updated_at: now,
      };
      return { post: updatedPost, comment: acceptedComment };
    },
  };
}
