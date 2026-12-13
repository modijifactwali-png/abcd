declare module 'mammoth/mammoth.browser' {
  export interface MammothMessage {
    type: string;
    message: string;
  }

  export interface MammothResult {
    value: string;
    messages: MammothMessage[];
  }

  export interface MammothInput {
    arrayBuffer: ArrayBuffer;
  }

  export interface MammothOptions {
    convertImage?: unknown;
    includeDefaultStyleMap?: boolean;
  }

  export function convertToHtml(
    input: MammothInput,
    options?: MammothOptions
  ): Promise<MammothResult>;

  export function extractRawText(
    input: MammothInput
  ): Promise<MammothResult>;

  export const images: {
    dataUri: unknown;
  };
}
