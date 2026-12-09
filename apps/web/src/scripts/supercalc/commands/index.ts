import type { SlashCategory } from './types';
import { TIEUHOC_COMMANDS } from './tieuhoc';
import { THCS_COMMANDS } from './thcs';
import { LOP10_COMMANDS } from './lop10';
import { LOP11_COMMANDS } from './lop11';
import { LOP12_COMMANDS } from './lop12';

export const SC_SLASH: SlashCategory[] = [
  ...TIEUHOC_COMMANDS,
  ...THCS_COMMANDS,
  ...LOP10_COMMANDS,
  ...LOP11_COMMANDS,
  ...LOP12_COMMANDS,
];
