const write = (level: string, message: string) =>
  console.log(`${new Date().toISOString()} ${level} ${message}`);

export const log = {
  info: (m: string) => write('INFO', m),
  error: (m: string) => write('ERROR', m),
};
