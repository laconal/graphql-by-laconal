export const unitOfWorkPortToken = Symbol('UnitOfWorkPort');

export interface UnitOfWorkPort {
  /**
   * Runs `work` atomically: everything it does through the repositories is
   * committed when it resolves and rolled back when it throws, and the
   * locks taken inside are released either way.
   */
  run<T>(work: () => Promise<T>): Promise<T>;
}
