import { logger } from './logger';

export type CircuitState = 'CLOSED' | 'OPEN' | 'HALF_OPEN';

export class CircuitBreaker {
  private state: CircuitState = 'CLOSED';
  private failureCount: number = 0;
  private lastFailureTime: number = 0;
  private readonly failureThreshold: number;
  private readonly resetTimeoutMs: number;

  constructor(failureThreshold: number = 3, resetTimeoutMs: number = 30000) {
    this.failureThreshold = failureThreshold;
    this.resetTimeoutMs = resetTimeoutMs;
  }

  public getState(): CircuitState {
    if (this.state === 'OPEN') {
      const now = Date.now();
      if (now - this.lastFailureTime > this.resetTimeoutMs) {
        this.state = 'HALF_OPEN';
        logger.info('[CircuitBreaker] Transitioning from OPEN to HALF_OPEN (Trial Mode)');
      }
    }
    return this.state;
  }

  public async execute<T>(action: () => Promise<T>, fallback: () => Promise<T>): Promise<T> {
    const currentState = this.getState();

    if (currentState === 'OPEN') {
      logger.warn('[CircuitBreaker] Circuit is OPEN. Executing immediate fallback strategy.');
      return fallback();
    }

    try {
      const result = await action();
      this.onSuccess();
      return result;
    } catch (err: any) {
      this.onFailure(err);
      logger.warn({ err: err.message, state: this.state }, '[CircuitBreaker] Action failed. Executing fallback strategy.');
      return fallback();
    }
  }

  private onSuccess(): void {
    this.failureCount = 0;
    if (this.state === 'HALF_OPEN') {
      this.state = 'CLOSED';
      logger.info('[CircuitBreaker] Trial succeeded. Circuit recovered to CLOSED.');
    }
  }

  private onFailure(err: any): void {
    this.failureCount++;
    this.lastFailureTime = Date.now();

    if (this.failureCount >= this.failureThreshold) {
      this.state = 'OPEN';
      logger.error(
        { failureCount: this.failureCount, err: err.message },
        `[CircuitBreaker] Failure threshold reached (${this.failureThreshold}). Circuit tripped to OPEN for ${this.resetTimeoutMs}ms.`
      );
    }
  }
}

export const aiCircuitBreaker = new CircuitBreaker(3, 30000);
