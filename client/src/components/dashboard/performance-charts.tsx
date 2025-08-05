import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowUpDown, Brain, Clock, Target } from "lucide-react";

interface PerformanceChartsProps {
  analytics: any;
  isLoading: boolean;
}

export default function PerformanceCharts({ analytics, isLoading }: PerformanceChartsProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i}>
            <CardHeader>
              <Skeleton className="h-6 w-32" />
              <Skeleton className="h-4 w-48" />
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  const directionPerf = analytics?.directionPerformance || { long: { trades: 0, wins: 0, winRate: 0 }, short: { trades: 0, wins: 0, winRate: 0 } };
  const confidenceAnalysis = analytics?.confidenceAnalysis || { avgConfidence: 0, highConfidenceWinRate: 0, highConfidenceTrades: 0 };
  const sessionPerf = analytics?.sessionPerformance || {};
  const strategyPerf = analytics?.strategyPerformance || {};

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8" data-testid="performance-charts">
      {/* Direction Performance */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <ArrowUpDown className="h-5 w-5" />
                Direction Performance
              </CardTitle>
              <p className="text-sm text-muted-foreground">Win rates by trade direction</p>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
              <div className="flex items-center space-x-3">
                <div className="w-3 h-3 bg-profit rounded-full"></div>
                <span className="font-medium">Long</span>
                <span className="text-sm text-muted-foreground">({directionPerf.long.trades} trades)</span>
              </div>
              <div className="text-right">
                <div className="font-semibold text-profit" data-testid="long-win-rate">
                  {directionPerf.long.winRate.toFixed(1)}%
                </div>
                <div className="text-sm text-muted-foreground">{directionPerf.long.wins} wins</div>
              </div>
            </div>
            
            <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
              <div className="flex items-center space-x-3">
                <div className="w-3 h-3 bg-loss rounded-full"></div>
                <span className="font-medium">Short</span>
                <span className="text-sm text-muted-foreground">({directionPerf.short.trades} trades)</span>
              </div>
              <div className="text-right">
                <div className="font-semibold text-profit" data-testid="short-win-rate">
                  {directionPerf.short.winRate.toFixed(1)}%
                </div>
                <div className="text-sm text-muted-foreground">{directionPerf.short.wins} wins</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Confidence Analysis */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Brain className="h-5 w-5" />
                Confidence Analysis
              </CardTitle>
              <p className="text-sm text-muted-foreground">Performance based on trade confidence</p>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
              <div>
                <div className="font-medium mb-1">Average Confidence</div>
                <div className="text-sm text-muted-foreground">All trades</div>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold text-primary" data-testid="avg-confidence">
                  {confidenceAnalysis.avgConfidence}/5
                </div>
                <div className="text-sm text-muted-foreground">{analytics?.totalTrades || 0} trades</div>
              </div>
            </div>
            
            <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
              <div>
                <div className="font-medium mb-1">High Confidence Win Rate</div>
                <div className="text-sm text-muted-foreground">Confidence ≥ 4</div>
              </div>
              <div className="text-right">
                <div className="text-xl font-bold text-profit" data-testid="high-confidence-win-rate">
                  {confidenceAnalysis.highConfidenceWinRate}%
                </div>
                <div className="text-sm text-muted-foreground">{confidenceAnalysis.highConfidenceTrades} trades</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Session Performance */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Session Performance
              </CardTitle>
              <p className="text-sm text-muted-foreground">Win rates by trading session</p>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {Object.entries(sessionPerf).map(([session, stats]: [string, any]) => (
              <div key={session} className="flex items-center justify-between py-2">
                <div className="flex items-center space-x-3">
                  <div className={`w-2 h-2 rounded-full ${
                    session === 'London' ? 'bg-blue-500' : 
                    session === 'New York' ? 'bg-green-500' : 
                    session === 'Asia' ? 'bg-yellow-500' : 'bg-purple-500'
                  }`}></div>
                  <span className="font-medium">{session}</span>
                </div>
                <div className="text-right">
                  <span className="font-semibold text-profit" data-testid={`${session.toLowerCase().replace(' ', '-')}-win-rate`}>
                    {stats.winRate.toFixed(1)}%
                  </span>
                  <span className="text-sm text-muted-foreground ml-2">({stats.trades} trades)</span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Strategy Performance */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5" />
                Strategy Performance
              </CardTitle>
              <p className="text-sm text-muted-foreground">Win rates by strategy</p>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {Object.entries(strategyPerf).map(([strategy, stats]: [string, any]) => (
              <div key={strategy} className="flex items-center justify-between py-2">
                <div className="flex items-center space-x-3">
                  <div className={`w-2 h-2 rounded-full ${
                    strategy === 'Breakout' ? 'bg-purple-500' : 
                    strategy === 'Mean Reversion' ? 'bg-red-500' : 
                    strategy === 'Trend Following' ? 'bg-orange-500' : 'bg-cyan-500'
                  }`}></div>
                  <span className="font-medium">{strategy}</span>
                </div>
                <div className="text-right">
                  <span className={`font-semibold ${stats.winRate >= 50 ? 'text-profit' : 'text-loss'}`} data-testid={`${strategy.toLowerCase().replace(' ', '-')}-win-rate`}>
                    {stats.winRate.toFixed(1)}%
                  </span>
                  <span className="text-sm text-muted-foreground ml-2">({stats.trades} trades)</span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
