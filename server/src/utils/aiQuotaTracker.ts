import { aiCircuitBreaker } from './circuitBreaker';

export class AIQuotaTracker {
  private totalCalls: number = 0;
  private cacheHits: number = 0;
  private cacheMisses: number = 0;
  private estimatedTokens: number = 0;
  private readonly costPer1kTokensUSD: number = 0.000125;

  public recordCall(estimatedTokens: number = 250): void {
    this.totalCalls++;
    this.cacheMisses++;
    this.estimatedTokens += estimatedTokens;
  }

  public recordCacheHit(): void {
    this.totalCalls++;
    this.cacheHits++;
  }

  public getStats() {
    const total = this.cacheHits + this.cacheMisses;
    const cacheHitRatio = total > 0 ? Math.round((this.cacheHits / total) * 100) : 0;
    const estimatedCostUSD = Number(((this.estimatedTokens / 1000) * this.costPer1kTokensUSD).toFixed(6));

    return {
      totalCalls: this.totalCalls,
      cacheHits: this.cacheHits,
      cacheMisses: this.cacheMisses,
      cacheHitRatio: `${cacheHitRatio}%`,
      estimatedTokens: this.estimatedTokens,
      estimatedCostUSD,
      circuitBreakerStatus: aiCircuitBreaker.getState(),
    };
  }
}

export const aiQuotaTracker = new AIQuotaTracker();
