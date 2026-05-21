// Step configuration (from STEPS_CONFIG env var)
export interface StepConfig {
  id: number;
  passwordHash: string;
  contentKey: string;
}

export interface StepsConfig {
  steps: StepConfig[];
  jwtSecret: string;
  jwtTtlSeconds: number;
}

// JWT token claims
export interface ProgressToken {
  iss: "nexus-th";
  sub: string;          // sessionId (UUID v4)
  iat: number;
  exp: number;
  jti: string;          // unique JWT ID
  step: number;         // current step the user is working on
  fp: string;           // fingerprint: SHA-256(ip + ua), 8 hex chars
  completed?: boolean;  // true when all steps are done
}

// Step content (from content/step_NN.json)
export interface StepContent {
  title?: string;
  body: string;
  hint?: string;
  visualElement?: {
    type: "ascii" | "image";
    value: string;
  };
  attachment?: StepAttachment;
}

export type StepAttachment =
  | {
      type: "pdf";
      label?: string;
    }
  | {
      type: "video";
      platform: "youtube" | "vimeo";
      videoId: string;
      startTime?: number;
      label?: string;
    };

// API response shapes
export interface ContentApiResponse {
  step: number;
  content: {
    title?: string;
    body: string;
    hint?: string;
    visualElement?: { type: "ascii" | "image"; value: string };
  };
  isLast: boolean;
  attachment?:
    | { type: "pdf"; label: string; url: string }
    | {
        type: "video";
        platform: "youtube" | "vimeo";
        videoId: string;
        startTime?: number;
        label?: string;
      };
}

export type ValidateApiResponse =
  | { success: true; nextPath: string; nextStep: number }
  | { success: false };

export type RevealCodeApiResponse =
  | { exhausted: false; code: string; platformUrl: string }
  | { exhausted: true };
