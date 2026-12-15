export interface TikzExample {
  id: string;
  label: string;
  code: string;
}

/**
 * Các ví dụ TikZ chèn nhanh vào ô soạn ở trang /cong-cu/tikz2svg/.
 * Đã kiểm chứng render qua Kroki (tkz-tab, pgfplots đều có sẵn trong
 * buildTikzDocument). Lưu ý tiêu đề tiếng Việt có dấu nặng như "hộp"
 * phải nằm trong $\text{...}$ để convertVietnameseToTex đổi thành tổ
 * hợp dấu T1 mà pdflatex dựng được.
 */
export const TIKZ_EXAMPLES: TikzExample[] = [
  {
    id: 'tam-giac-co-ban',
    label: 'Tam giác cơ bản',
    code: String.raw`\begin{tikzpicture}
  \draw[->] (-1,0) -- (4,0) node[right] {$x$};
  \draw[->] (0,-1) -- (0,3) node[above] {$y$};
  \draw[blue,thick] (0,0) -- (3,2) -- (3,0) -- cycle;
  \node[below left] at (0,0) {$O$};
\end{tikzpicture}`,
  },
  {
    id: 'bang-bien-thien-bac-ba',
    label: 'Bảng biến thiên y = x³ − 3x² + 1',
    code: String.raw`\begin{tikzpicture}[font=\normalsize]
  \node at (0,1.2) {$y=x^3-3x^2+1$};
  \tkzTabInit[nocadre=True,lgt=1.5,espcl=2.2,deltacl=0.6]
  {$x$ /1, $y'$ /1, $y$ /2.2}
  {$-\infty$, $0$, $2$, $+\infty$}
  \tkzTabLine{, +, 0, -, 0, +,}
  \tkzTabVar{ -/ $-\infty$, +/ $1$, -/ $-3$, +/ $+\infty$}
\end{tikzpicture}`,
  },
  {
    id: 'do-thi-bac-ba',
    label: 'Đồ thị y = x³ − 3x² + 1',
    code: String.raw`\begin{tikzpicture}
  \begin{axis}[
    axis lines=middle,
    xlabel={$x$}, ylabel={$y$},
    xmin=-1.5, xmax=3.5, ymin=-4.5, ymax=3,
    xtick={-1,0,1,2,3}, ytick={-3,-2,-1,0,1,2},
    grid=both, grid style={dashed,gray!30},
    title={$y=x^3-3x^2+1$},
    width=10cm, height=7cm,
  ]
    \addplot[blue,thick,smooth,domain=-1.5:3.5,samples=100]{x^3-3*x^2+1};
    \addplot[red,only marks,mark=*,mark size=2pt] coordinates {(0,1) (2,-3)};
    \node[above left] at (axis cs:0,1) {$(0;1)$};
    \node[below right] at (axis cs:2,-3) {$(2;-3)$};
  \end{axis}
\end{tikzpicture}`,
  },
  {
    id: 'hinh-chop-tam-giac',
    label: 'Hình chóp tam giác S.ABC',
    code: String.raw`\begin{tikzpicture}[scale=0.95,line join=round,line cap=round,>=stealth]
  \coordinate (A) at (0,0);
  \coordinate (S) at (0,3);
  \coordinate (B) at (-1.4,-1.1);
  \coordinate (C) at (3.4,0);
  \draw pic[angle radius=3mm,draw] {right angle = S--A--C};
  \draw pic[angle radius=3mm,draw] {right angle = S--A--B};
  \draw[dashed] (A)--(C);
  \draw (S)--(A) (S)--(B) (S)--(C) (A)--(B) (B)--(C);
  \node[above] at (S) {$S$};
  \node[below left] at (A) {$A$};
  \node[below left] at (B) {$B$};
  \node[right] at (C) {$C$};
  \node at (1,3.6) {Hình chóp $S.ABC$};
\end{tikzpicture}`,
  },
  {
    id: 'hinh-hop',
    label: "Hình hộp ABCD.A'B'C'D'",
    code: String.raw`\begin{tikzpicture}[scale=0.95,line join=round,line cap=round,>=stealth]
  \coordinate (A) at (0,0);
  \coordinate (B) at (4,0);
  \coordinate (C) at (5,1.2);
  \coordinate (D) at (1,1.2);
  \coordinate (Ap) at (0,2.6);
  \coordinate (Bp) at (4,2.6);
  \coordinate (Cp) at (5,3.8);
  \coordinate (Dp) at (1,3.8);
  \draw[dashed] (D)--(A) (D)--(C) (D)--(Dp);
  \draw (A)--(B)--(C) (A)--(Ap)--(Bp) (B)--(Bp) (Bp)--(Cp)--(C) (Ap)--(Dp)--(Cp);
  \node[below left] at (A) {$A$};
  \node[below right] at (B) {$B$};
  \node[right] at (C) {$C$};
  \node[left] at (D) {$D$};
  \node[left] at (Ap) {$A'$};
  \node[above left] at (Bp) {$B'$};
  \node[right] at (Cp) {$C'$};
  \node[above] at (Dp) {$D'$};
  \node at (2.5,4.4) {$\text{Hình hộp }ABCD.A'B'C'D'$};
\end{tikzpicture}`,
  },
];
