export interface SlashCommand {
  cmd: string;
  desc: string;
}

export interface SlashCategory {
  id: string;
  alias: string[];
  label: string;
  commands: SlashCommand[];
}
