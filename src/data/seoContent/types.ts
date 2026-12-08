export interface ToolSeoFaq {
  question: string;
  answer: string;
}

export interface ToolSeoProfile {
  seoTitle: string;
  seoDescription: string;
  whatIs: string;
  whyUse: string;
  faqs: ToolSeoFaq[];
}
