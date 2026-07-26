export interface ExtractedFrameFile {
  timestamp: number;
  filePath: string;
}

export interface AISceneAnalysis {
  timestamp: number;
  confidence: number;
  clothing: {
    shirt_type: string;
    shirt_color: string;
    pants_type: string;
    pants_color: string;
  };
  accessories: string[];
  gender_estimate: string;
  description: string;
  tags: string[];

  // Phase 5C: Enhanced AI Perception
  peopleCount?: number;
  objects?: string[];
  vehicles?: string[];
  crowdSize?: string;
  behaviour?: string;
  movement?: string;
  interactions?: string[];
  activities?: string[];
  riskLevel?: 'low' | 'medium' | 'high' | 'critical';
  sceneSummary?: string;
}
