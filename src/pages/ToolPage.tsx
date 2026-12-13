import React, { Suspense, lazy } from 'react';
import { Loader2 } from 'lucide-react';
import { TOOL_MAP, type ToolSlug } from '../data/toolsCatalog';
import { ToolPageLayout } from '../components/ToolPageLayout';

const TOOL_COMPONENTS: Record<ToolSlug, React.LazyExoticComponent<React.ComponentType>> = {
  // Image Tools
  'image-compressor': lazy(() =>
    import('../tools/image/ImageCompressorTool').then((m) => ({ default: m.ImageCompressorTool }))
  ),
  'image-editor': lazy(() =>
    import('../tools/image/ImageEditorTool').then((m) => ({ default: m.ImageEditorTool }))
  ),
  'image-background-remover': lazy(() =>
    import('../tools/image/ImageBackgroundRemoverTool').then((m) => ({
      default: m.ImageBackgroundRemoverTool,
    }))
  ),
  'image-resizer': lazy(() =>
    import('../tools/image/ImageResizerTool').then((m) => ({ default: m.ImageResizerTool }))
  ),
  'image-converter': lazy(() =>
    import('../tools/image/ImageConverterTool').then((m) => ({ default: m.ImageConverterTool }))
  ),
  'image-cropper': lazy(() =>
    import('../tools/image/ImageCropperTool').then((m) => ({ default: m.ImageCropperTool }))
  ),
  'image-metadata-viewer': lazy(() =>
    import('../tools/image/ImageExtraTools').then((m) => ({ default: m.ImageMetadataViewerTool }))
  ),
  'image-watermark-tool': lazy(() =>
    import('../tools/image/ImageExtraTools').then((m) => ({ default: m.ImageWatermarkTool }))
  ),

  // PDF Tools
  'pdf-merger': lazy(() =>
    import('../tools/pdf/PdfMergerTool').then((m) => ({ default: m.PdfMergerTool }))
  ),
  'pdf-splitter': lazy(() =>
    import('../tools/pdf/PdfSplitterTool').then((m) => ({ default: m.PdfSplitterTool }))
  ),
  'pdf-to-jpg': lazy(() =>
    import('../tools/pdf/PdfToJpgTool').then((m) => ({ default: m.PdfToJpgTool }))
  ),
  'image-to-pdf': lazy(() =>
    import('../tools/pdf/ImageToPdfTool').then((m) => ({ default: m.ImageToPdfTool }))
  ),
  'pdf-compressor': lazy(() =>
    import('../tools/pdf/PdfExtraToolsA').then((m) => ({ default: m.PdfCompressorTool }))
  ),
  'pdf-page-extractor': lazy(() =>
    import('../tools/pdf/PdfExtraToolsA').then((m) => ({ default: m.PdfPageExtractorTool }))
  ),
  'pdf-page-rotator': lazy(() =>
    import('../tools/pdf/PdfExtraToolsA').then((m) => ({ default: m.PdfPageRotatorTool }))
  ),
  'pdf-page-reorder': lazy(() =>
    import('../tools/pdf/PdfExtraToolsA').then((m) => ({ default: m.PdfPageReorderTool }))
  ),
  'pdf-metadata-viewer': lazy(() =>
    import('../tools/pdf/PdfExtraToolsA').then((m) => ({ default: m.PdfMetadataViewerTool }))
  ),
  'pdf-password-protection': lazy(() =>
    import('../tools/pdf/PdfExtraToolsB').then((m) => ({ default: m.PdfPasswordProtectionTool }))
  ),
  'pdf-unlocker': lazy(() =>
    import('../tools/pdf/PdfExtraToolsB').then((m) => ({ default: m.PdfUnlockerTool }))
  ),
  'pdf-watermark-tool': lazy(() =>
    import('../tools/pdf/PdfExtraToolsB').then((m) => ({ default: m.PdfWatermarkTool }))
  ),
  'pdf-page-numbering': lazy(() =>
    import('../tools/pdf/PdfExtraToolsB').then((m) => ({ default: m.PdfPageNumberingTool }))
  ),
  'pdf-viewer': lazy(() =>
    import('../tools/pdf/PdfExtraToolsB').then((m) => ({ default: m.PdfViewerTool }))
  ),
  'pdf-text-extractor': lazy(() =>
    import('../tools/pdf/PdfExtraToolsB').then((m) => ({ default: m.PdfTextExtractorTool }))
  ),
  'pdf-converter': lazy(() =>
    import('../tools/pdf/PdfConverterHubTool').then((m) => ({ default: m.PdfConverterHubTool }))
  ),

  // Video Tools
  'video-upscaler': lazy(() =>
    import('../tools/video/VideoQualityUpscalerTool').then((m) => ({
      default: m.VideoQualityUpscalerTool,
    }))
  ),
  'video-subtitle-remover': lazy(() =>
    import('../tools/video/VideoSubtitleRemoverTool').then((m) => ({
      default: m.VideoSubtitleRemoverTool,
    }))
  ),
  'video-converter': lazy(() =>
    import('../tools/video/VideoToolsA').then((m) => ({ default: m.VideoConverterTool }))
  ),
  'video-to-gif': lazy(() =>
    import('../tools/video/VideoToolsA').then((m) => ({ default: m.VideoToGifTool }))
  ),
  'extract-audio-from-video': lazy(() =>
    import('../tools/video/VideoToolsA').then((m) => ({ default: m.ExtractAudioTool }))
  ),
  'video-compressor': lazy(() =>
    import('../tools/other/VideoCompressorTool').then((m) => ({ default: m.VideoCompressorTool }))
  ),
  'mute-video': lazy(() =>
    import('../tools/video/VideoToolsB').then((m) => ({ default: m.MuteVideoTool }))
  ),
  'video-watermark': lazy(() =>
    import('../tools/video/VideoToolsB').then((m) => ({ default: m.VideoWatermarkTool }))
  ),
  'change-video-speed': lazy(() =>
    import('../tools/video/VideoToolsB').then((m) => ({ default: m.ChangeVideoSpeedTool }))
  ),

  // Calculators
  'negative-marking-calculator': lazy(() =>
    import('../tools/calculators/NegativeMarkingCalculatorTool').then((m) => ({
      default: m.NegativeMarkingCalculatorTool,
    }))
  ),
  'percentage-calculator': lazy(() =>
    import('../tools/calculators/PercentageCalculatorTool').then((m) => ({ default: m.PercentageCalculatorTool }))
  ),
  'age-calculator': lazy(() =>
    import('../tools/calculators/AgeCalculatorTool').then((m) => ({ default: m.AgeCalculatorTool }))
  ),
  'discount-calculator': lazy(() =>
    import('../tools/calculators/DiscountCalculatorTool').then((m) => ({ default: m.DiscountCalculatorTool }))
  ),
  'bmi-calculator': lazy(() =>
    import('../tools/calculators/CalculatorExtraToolsA').then((m) => ({ default: m.BmiCalculatorTool }))
  ),
  'loan-emi-calculator': lazy(() =>
    import('../tools/calculators/CalculatorExtraToolsA').then((m) => ({ default: m.LoanEmiCalculatorTool }))
  ),
  'sip-calculator': lazy(() =>
    import('../tools/calculators/CalculatorExtraToolsA').then((m) => ({ default: m.SipCalculatorTool }))
  ),
  'compound-interest-calculator': lazy(() =>
    import('../tools/calculators/CalculatorExtraToolsA').then((m) => ({ default: m.CompoundInterestCalculatorTool }))
  ),
  'gst-calculator': lazy(() =>
    import('../tools/calculators/CalculatorExtraToolsA').then((m) => ({ default: m.GstCalculatorTool }))
  ),
  'salary-calculator': lazy(() =>
    import('../tools/calculators/CalculatorExtraToolsA').then((m) => ({ default: m.SalaryCalculatorTool }))
  ),
  'tax-calculator': lazy(() =>
    import('../tools/calculators/CalculatorExtraToolsB').then((m) => ({ default: m.TaxCalculatorTool }))
  ),
  'profit-margin-calculator': lazy(() =>
    import('../tools/calculators/CalculatorExtraToolsB').then((m) => ({ default: m.ProfitMarginCalculatorTool }))
  ),
  'sales-tax-calculator': lazy(() =>
    import('../tools/calculators/CalculatorExtraToolsB').then((m) => ({ default: m.SalesTaxCalculatorTool }))
  ),
  'date-difference-calculator': lazy(() =>
    import('../tools/calculators/CalculatorExtraToolsB').then((m) => ({ default: m.DateDifferenceCalculatorTool }))
  ),
  'time-calculator': lazy(() =>
    import('../tools/calculators/CalculatorExtraToolsB').then((m) => ({ default: m.TimeCalculatorTool }))
  ),
  'average-calculator': lazy(() =>
    import('../tools/calculators/CalculatorExtraToolsB').then((m) => ({ default: m.AverageCalculatorTool }))
  ),

  // Text Tools
  'word-counter': lazy(() =>
    import('../tools/text/WordCounterTool').then((m) => ({ default: m.WordCounterTool }))
  ),
  'case-converter': lazy(() =>
    import('../tools/text/CaseConverterTool').then((m) => ({ default: m.CaseConverterTool }))
  ),
  'text-repeater': lazy(() =>
    import('../tools/text/TextRepeaterTool').then((m) => ({ default: m.TextRepeaterTool }))
  ),
  'character-counter': lazy(() =>
    import('../tools/text/TextExtraToolsA').then((m) => ({ default: m.CharacterCounterTool }))
  ),
  'remove-duplicate-lines': lazy(() =>
    import('../tools/text/TextExtraToolsA').then((m) => ({ default: m.RemoveDuplicateLinesTool }))
  ),
  'remove-extra-spaces': lazy(() =>
    import('../tools/text/TextExtraToolsA').then((m) => ({ default: m.RemoveExtraSpacesTool }))
  ),
  'text-sorter': lazy(() =>
    import('../tools/text/TextExtraToolsA').then((m) => ({ default: m.TextSorterTool }))
  ),
  'reverse-text-generator': lazy(() =>
    import('../tools/text/TextExtraToolsA').then((m) => ({ default: m.ReverseTextTool }))
  ),
  'find-and-replace': lazy(() =>
    import('../tools/text/TextExtraToolsA').then((m) => ({ default: m.FindAndReplaceTool }))
  ),
  'text-to-slug-converter': lazy(() =>
    import('../tools/text/TextExtraToolsB').then((m) => ({ default: m.TextToSlugTool }))
  ),
  'lorem-ipsum-generator': lazy(() =>
    import('../tools/text/TextExtraToolsB').then((m) => ({ default: m.LoremIpsumGeneratorTool }))
  ),
  'random-text-generator': lazy(() =>
    import('../tools/text/TextExtraToolsB').then((m) => ({ default: m.RandomTextGeneratorTool }))
  ),
  'text-comparison-tool': lazy(() =>
    import('../tools/text/TextExtraToolsB').then((m) => ({ default: m.TextComparisonTool }))
  ),
  'line-counter': lazy(() =>
    import('../tools/text/TextExtraToolsB').then((m) => ({ default: m.LineCounterTool }))
  ),
  'reading-time-calculator': lazy(() =>
    import('../tools/text/TextExtraToolsB').then((m) => ({ default: m.ReadingTimeCalculatorTool }))
  ),

  // Developer Tools
  'json-formatter': lazy(() =>
    import('../tools/developer/JsonFormatterTool').then((m) => ({ default: m.JsonFormatterTool }))
  ),
  'base64-encoder-decoder': lazy(() =>
    import('../tools/developer/Base64Tool').then((m) => ({ default: m.Base64Tool }))
  ),
  'json-validator': lazy(() =>
    import('../tools/developer/DevExtraToolsA').then((m) => ({ default: m.JsonValidatorTool }))
  ),
  'json-minifier': lazy(() =>
    import('../tools/developer/DevExtraToolsA').then((m) => ({ default: m.JsonMinifierTool }))
  ),
  'html-formatter': lazy(() =>
    import('../tools/developer/DevExtraToolsA').then((m) => ({ default: m.HtmlFormatterTool }))
  ),
  'css-formatter': lazy(() =>
    import('../tools/developer/DevExtraToolsA').then((m) => ({ default: m.CssFormatterTool }))
  ),
  'javascript-minifier': lazy(() =>
    import('../tools/developer/DevExtraToolsA').then((m) => ({ default: m.JsMinifierTool }))
  ),
  'html-entity-encoder': lazy(() =>
    import('../tools/developer/DevExtraToolsA').then((m) => ({ default: m.HtmlEntityEncoderTool }))
  ),
  'uuid-generator': lazy(() =>
    import('../tools/developer/DevExtraToolsB').then((m) => ({ default: m.UuidGeneratorTool }))
  ),
  'hash-generator': lazy(() =>
    import('../tools/developer/DevExtraToolsB').then((m) => ({ default: m.HashGeneratorTool }))
  ),
  'unix-timestamp-converter': lazy(() =>
    import('../tools/developer/DevExtraToolsB').then((m) => ({ default: m.UnixTimestampTool }))
  ),
  'regex-tester': lazy(() =>
    import('../tools/developer/DevExtraToolsB').then((m) => ({ default: m.RegexTesterTool }))
  ),
  'jwt-decoder': lazy(() =>
    import('../tools/developer/DevExtraToolsB').then((m) => ({ default: m.JwtDecoderTool }))
  ),
  'html-preview-editor': lazy(() =>
    import('../tools/developer/DevExtraToolsB').then((m) => ({ default: m.HtmlPreviewEditorTool }))
  ),

  // Other Utility Tools
  'qr-code-generator': lazy(() =>
    import('../tools/other/QrCodeGeneratorTool').then((m) => ({ default: m.QrCodeGeneratorTool }))
  ),
  'password-generator': lazy(() =>
    import('../tools/other/PasswordGeneratorTool').then((m) => ({ default: m.PasswordGeneratorTool }))
  ),
  'unit-converter': lazy(() =>
    import('../tools/other/UnitConverterTool').then((m) => ({ default: m.UnitConverterTool }))
  ),
  'color-picker': lazy(() =>
    import('../tools/other/ColorPickerTool').then((m) => ({ default: m.ColorPickerTool }))
  ),
  'url-encoder-decoder': lazy(() =>
    import('../tools/other/UrlEncoderDecoderTool').then((m) => ({ default: m.UrlEncoderDecoderTool }))
  ),
  'color-palette-generator': lazy(() =>
    import('../tools/other/OtherExtraToolsA').then((m) => ({ default: m.ColorPaletteGeneratorTool }))
  ),
  'favicon-generator': lazy(() =>
    import('../tools/other/OtherExtraToolsA').then((m) => ({ default: m.FaviconGeneratorTool }))
  ),
  'random-number-generator': lazy(() =>
    import('../tools/other/OtherExtraToolsA').then((m) => ({ default: m.RandomNumberGeneratorTool }))
  ),
  'random-name-generator': lazy(() =>
    import('../tools/other/OtherExtraToolsA').then((m) => ({ default: m.RandomNameGeneratorTool }))
  ),
  'typing-speed-test': lazy(() =>
    import('../tools/other/OtherExtraToolsA').then((m) => ({ default: m.TypingSpeedTestTool }))
  ),
  stopwatch: lazy(() =>
    import('../tools/other/OtherExtraToolsB').then((m) => ({ default: m.StopwatchTool }))
  ),
  'countdown-timer': lazy(() =>
    import('../tools/other/OtherExtraToolsB').then((m) => ({ default: m.CountdownTimerTool }))
  ),
  'world-clock': lazy(() =>
    import('../tools/other/OtherExtraToolsB').then((m) => ({ default: m.WorldClockTool }))
  ),
  'binary-converter': lazy(() =>
    import('../tools/other/OtherExtraToolsB').then((m) => ({ default: m.BinaryConverterTool }))
  ),
  'roman-numeral-converter': lazy(() =>
    import('../tools/other/OtherExtraToolsB').then((m) => ({ default: m.RomanNumeralConverterTool }))
  ),

  // Social Media Tools
  'youtube-description-generator': lazy(() =>
    import('../tools/social/SocialMediaToolsA').then((m) => ({ default: m.YoutubeDescriptionGeneratorTool }))
  ),
  'youtube-hashtag-generator': lazy(() =>
    import('../tools/social/SocialMediaToolsA').then((m) => ({ default: m.YoutubeHashtagGeneratorTool }))
  ),
  'instagram-bio-generator': lazy(() =>
    import('../tools/social/SocialMediaToolsA').then((m) => ({ default: m.InstagramBioGeneratorTool }))
  ),
  'instagram-caption-generator': lazy(() =>
    import('../tools/social/SocialMediaToolsB').then((m) => ({ default: m.InstagramCaptionGeneratorTool }))
  ),
  'hashtag-generator': lazy(() =>
    import('../tools/social/SocialMediaToolsB').then((m) => ({ default: m.HashtagGeneratorTool }))
  ),
  'social-media-character-counter': lazy(() =>
    import('../tools/social/SocialMediaToolsB').then((m) => ({ default: m.SocialMediaCharCounterTool }))
  ),
  'youtube-rpm-calculator': lazy(() =>
    import('../tools/social/SocialMediaToolsB').then((m) => ({ default: m.YoutubeRpmCalculatorTool }))
  ),
  'instagram-engagement-rate-calculator': lazy(() =>
    import('../tools/social/SocialMediaToolsB').then((m) => ({ default: m.InstagramEngagementCalculatorTool }))
  ),

  // AI Productivity Tools (6)
  'chat-with-pdf': lazy(() =>
    import('../tools/ai/AiProductivityToolsA').then((m) => ({ default: m.ChatWithPdfTool }))
  ),
  'ai-resume-builder': lazy(() =>
    import('../tools/ai/AiProductivityToolsA').then((m) => ({ default: m.AiResumeBuilderTool }))
  ),
  'ai-email-writer': lazy(() =>
    import('../tools/ai/AiProductivityToolsA').then((m) => ({ default: m.AiEmailWriterTool }))
  ),
  'ai-meeting-notes': lazy(() =>
    import('../tools/ai/AiProductivityToolsB').then((m) => ({ default: m.AiMeetingNotesTool }))
  ),
  'ai-text-summarizer': lazy(() =>
    import('../tools/ai/AiProductivityToolsB').then((m) => ({ default: m.AiTextSummarizerTool }))
  ),
  'ai-grammar-checker': lazy(() =>
    import('../tools/ai/AiProductivityToolsB').then((m) => ({ default: m.AiGrammarCheckerTool }))
  ),

  // Advanced Document & File Tools (6)
  'pdf-ocr': lazy(() =>
    import('../tools/pdf/PdfAdvancedToolsA').then((m) => ({ default: m.PdfOcrTool }))
  ),
  'epub-converter': lazy(() =>
    import('../tools/pdf/PdfAdvancedToolsA').then((m) => ({ default: m.EpubConverterTool }))
  ),
  'pdf-form-filler': lazy(() =>
    import('../tools/pdf/PdfAdvancedToolsA').then((m) => ({ default: m.PdfFormFillerTool }))
  ),
  'markdown-to-docx': lazy(() =>
    import('../tools/pdf/PdfAdvancedToolsB').then((m) => ({ default: m.MarkdownToDocxTool }))
  ),
  'excel-to-csv-json': lazy(() =>
    import('../tools/pdf/PdfAdvancedToolsB').then((m) => ({ default: m.ExcelToCsvJsonTool }))
  ),
  'pdf-compare': lazy(() =>
    import('../tools/pdf/PdfAdvancedToolsB').then((m) => ({ default: m.PdfCompareTool }))
  ),

  // Advanced Image Tools (6)
  'heic-to-jpg': lazy(() =>
    import('../tools/image/ImageAdvancedToolsA').then((m) => ({ default: m.HeicToJpgTool }))
  ),
  'svg-to-png': lazy(() =>
    import('../tools/image/ImageAdvancedToolsA').then((m) => ({ default: m.SvgToPngTool }))
  ),
  'image-to-text-ocr': lazy(() =>
    import('../tools/image/ImageAdvancedToolsA').then((m) => ({ default: m.ImageToTextOcrTool }))
  ),
  'photo-collage-maker': lazy(() =>
    import('../tools/image/ImageAdvancedToolsB').then((m) => ({ default: m.PhotoCollageMakerTool }))
  ),
  'bulk-image-resizer': lazy(() =>
    import('../tools/image/ImageAdvancedToolsB').then((m) => ({ default: m.BulkImageResizerTool }))
  ),
  'image-to-svg-converter': lazy(() =>
    import('../tools/image/ImageAdvancedToolsB').then((m) => ({ default: m.ImageToSvgConverterTool }))
  ),

  // Advanced Video & Audio Tools (5)
  'video-trimmer': lazy(() =>
    import('../tools/video/AudioVideoAdvancedTools').then((m) => ({ default: m.VideoTrimmerTool }))
  ),
  'audio-converter': lazy(() =>
    import('../tools/video/AudioVideoAdvancedTools').then((m) => ({ default: m.AudioConverterTool }))
  ),
  'audio-trimmer': lazy(() =>
    import('../tools/video/AudioVideoAdvancedTools').then((m) => ({ default: m.AudioTrimmerTool }))
  ),
  'video-frame-extractor': lazy(() =>
    import('../tools/video/AudioVideoAdvancedTools').then((m) => ({ default: m.VideoFrameExtractorTool }))
  ),
  'audio-merger': lazy(() =>
    import('../tools/video/AudioVideoAdvancedTools').then((m) => ({ default: m.AudioMergerTool }))
  ),

  // Advanced Developer & Data Tools (5)
  'csv-to-json': lazy(() =>
    import('../tools/developer/DevDataAdvancedTools').then((m) => ({ default: m.CsvToJsonTool }))
  ),
  'xml-formatter': lazy(() =>
    import('../tools/developer/DevDataAdvancedTools').then((m) => ({ default: m.XmlFormatterTool }))
  ),
  'sql-formatter': lazy(() =>
    import('../tools/developer/DevDataAdvancedTools').then((m) => ({ default: m.SqlFormatterTool }))
  ),
  'cron-expression-generator': lazy(() =>
    import('../tools/developer/DevDataAdvancedTools').then((m) => ({ default: m.CronExpressionGeneratorTool }))
  ),
  'color-contrast-checker': lazy(() =>
    import('../tools/developer/DevDataAdvancedTools').then((m) => ({ default: m.ColorContrastCheckerTool }))
  ),

  // Business & Productivity Tools (2)
  'invoice-generator': lazy(() =>
    import('../tools/other/BusinessProductivityTools').then((m) => ({ default: m.InvoiceGeneratorTool }))
  ),
  'time-zone-meeting-planner': lazy(() =>
    import('../tools/other/BusinessProductivityTools').then((m) => ({ default: m.TimeZoneMeetingPlannerTool }))
  ),
};

export function ToolPage({ slug }: { slug: ToolSlug }) {
  const tool = TOOL_MAP[slug];
  const ToolComponent = TOOL_COMPONENTS[slug];

  return (
    <ToolPageLayout tool={tool}>
      <Suspense
        fallback={
          <div className="flex min-h-[220px] items-center justify-center gap-2.5 text-sm text-[#64748B]">
            <Loader2 className="h-4 w-4 animate-spin text-[#2563EB]" aria-hidden="true" />
            <span>Loading {tool.name}...</span>
          </div>
        }
      >
        <ToolComponent />
      </Suspense>
    </ToolPageLayout>
  );
}
