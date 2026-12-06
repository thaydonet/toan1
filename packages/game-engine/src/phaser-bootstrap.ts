import type Phaser from 'phaser';

export interface PhaserMountOptions {
  parent: HTMLElement;
  width: number;
  height: number;
  backgroundColor?: string;
  createScene: (phaser: typeof Phaser) => Phaser.Types.Scenes.SceneType;
}

export interface MountedPhaserGame {
  destroy: () => void;
}

/**
 * Dynamically imports Phaser only when called by a game route and mounts a responsive 2D canvas.
 */
export async function mountPhaserGame(options: PhaserMountOptions): Promise<MountedPhaserGame> {
  const mod = await import('phaser');
  const PhaserLib = (mod.default ?? mod) as typeof Phaser;

  const game = new PhaserLib.Game({
    type: PhaserLib.CANVAS,
    parent: options.parent,
    width: options.width,
    height: options.height,
    backgroundColor: options.backgroundColor ?? '#081425',
    scale: {
      mode: PhaserLib.Scale.FIT,
      autoCenter: PhaserLib.Scale.CENTER_BOTH,
    },
    scene: options.createScene(PhaserLib),
  });

  return {
    destroy: () => {
      game.destroy(true);
    },
  };
}
