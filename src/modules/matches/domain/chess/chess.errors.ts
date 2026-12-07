export class IllegalChessMoveError extends Error {
  constructor(cause: unknown) {
    super('The move is illegal in the current position.', { cause });

    this.name = 'IllegalChessMoveError';
  }
}