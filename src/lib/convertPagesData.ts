export interface ConvertFaqItem {
  question: string;
  answer: string;
}

export interface ConvertPageData {
  slug: string;
  title: string;
  metaDescription: string;
  h1: string;
  subtitle: string;
  content: string[];
  faqs: ConvertFaqItem[];
  defaultOutputFormat: "mp3" | "jpg" | "webp" | "docx" | "pdf" | "mp4" | "gif";
  defaultCompressMode?: boolean;
  badgeLabel: string;
  relatedSlugs: string[];
}

export const CONVERT_PAGES_DATA: Record<string, ConvertPageData> = {
  "mp4-to-mp3": {
    slug: "mp4-to-mp3",
    title: "Free MP4 to MP3 Converter Online | QuickConvert",
    metaDescription:
      "Convert MP4 video to MP3 audio online for free in your browser. Extract crisp 320kbps MP3 tracks locally with FFmpeg WebAssembly—100% private with zero uploads.",
    h1: "Convert MP4 to MP3 for Free",
    subtitle:
      "Extract high-quality MP3 audio from any MP4 video directly inside your browser—no uploads, no limits, and instant downloads.",
    badgeLabel: "Audio Extraction • Pre-selected to MP3",
    defaultOutputFormat: "mp3",
    content: [
      "Extracting clean audio from an MP4 video is essential when you want to turn recorded lectures, podcast interviews, webinars, or music clips into lightweight MP3 tracks you can play anywhere. Traditional online converters force you to upload bulky video files to third-party servers, wait in slow processing queues, and wonder who still has access to your private recordings afterward.",
      "QuickConvert solves both speed and privacy with client-side FFmpeg WebAssembly conversion. When you drop an MP4 file into the converter above, your browser automatically pre-selects MP3 as the output format and extracts the audio track locally inside your device's memory. Not a single byte of your video is ever uploaded over the internet, making this tool 100% private even for confidential client meetings, voice journals, or unreleased creator footage.",
      "You can also fine-tune audio bitrate (128k, 192k, or 320k) or trim specific start and end timestamps before converting, giving you broadcast-ready MP3 files in seconds with zero watermarks, zero sign-ups, and zero daily conversion caps.",
    ],
    faqs: [
      {
        question: "Is it safe to convert private MP4 videos to MP3 here?",
        answer:
          "Yes. QuickConvert runs FFmpeg WebAssembly completely locally inside your web browser. Your MP4 files never leave your computer or phone, and all temporary memory clears automatically when you close the tab.",
      },
      {
        question: "Does converting MP4 to MP3 reduce audio quality?",
        answer:
          "By default, our converter preserves crisp stereo sound and lets you open Advanced Settings to choose up to 320kbps MP3 bitrate for studio-clear speech and music.",
      },
      {
        question: "Can I extract only a short clip from a long MP4 video?",
        answer:
          "Yes. Click Advanced Options on any queued video to enter Start and End trim timestamps, and QuickConvert will export just that exact audio segment as an MP3.",
      },
    ],
    relatedSlugs: ["mov-to-mp4", "compress-video", "video-to-gif"],
  },

  "heic-to-jpg": {
    slug: "heic-to-jpg",
    title: "Free HEIC to JPG Converter Online (iPhone Photos) | QuickConvert",
    metaDescription:
      "Convert iPhone HEIC photos to universal JPG online for free. Batch convert HEIC to JPEG locally in your browser with 100% privacy and zero server uploads.",
    h1: "Convert HEIC to JPG for Free",
    subtitle:
      "Turn Apple iPhone HEIC images into universal JPG photos that open cleanly on Windows 11, Android, web forms, and photo printers.",
    badgeLabel: "Image Conversion • Pre-selected to JPG",
    defaultOutputFormat: "jpg",
    content: [
      "Apple iPhones save photos in the HEIC (High Efficiency Image Container) format by default to save storage space. While HEIC looks great on iOS, it regularly breaks when you transfer photos to Windows PCs, attach ID scans to government portals, upload product images to marketplaces, or share files with older apps that only accept standard JPG files.",
      "Instead of sending personal family photos, passport scans, or confidential work screenshots to an unknown cloud server, QuickConvert performs HEIC to JPG conversion 100% privately inside your own browser. Our converter automatically pre-selects JPG output, supports drag-and-drop batch conversion of multiple photos at once, and preserves sharp color accuracy without adding watermarks or requiring an account.",
      "Need smaller file sizes for email attachments or web uploads? Open Advanced Options to adjust JPG quality or set exact pixel dimensions so every converted photo fits upload limits effortlessly while staying strictly on your own device.",
    ],
    faqs: [
      {
        question: "Are my personal iPhone HEIC photos uploaded to a server?",
        answer:
          "Never. All image decoding and JPG encoding happen directly inside your browser memory, keeping family pictures and sensitive document photos 100% private on your device.",
      },
      {
        question: "Can I convert multiple HEIC photos to JPG at the same time?",
        answer:
          "Yes. Drag and drop an entire batch of HEIC images into the dropzone above, and click Convert All to turn every image into a standard JPG in seconds.",
      },
      {
        question: "Will converting HEIC to JPG work on Windows 11 and Android?",
        answer:
          "Yes. Standard JPG files generated by QuickConvert open natively on Windows 10/11, macOS, Android, iOS, Microsoft Office, and virtually every website upload form.",
      },
    ],
    relatedSlugs: ["webp-to-jpg", "png-to-webp", "compress-image"],
  },

  "png-to-webp": {
    slug: "png-to-webp",
    title: "Free PNG to WebP Converter Online (Core Web Vitals) | QuickConvert",
    metaDescription:
      "Convert PNG to WebP online for free to shrink image size by up to 70% while keeping transparency. 100% browser-local conversion with zero uploads or sign-up.",
    h1: "Convert PNG to WebP for Free",
    subtitle:
      "Shrink heavy PNG graphics into ultra-lightweight WebP images with full alpha transparency for faster websites and better Core Web Vitals.",
    badgeLabel: "Web Optimization • Pre-selected to WebP",
    defaultOutputFormat: "webp",
    content: [
      "Large uncompressed PNG files are one of the most common reasons websites fail Google Core Web Vitals and suffer slow Largest Contentful Paint (LCP) scores. Converting PNG graphics, hero banners, UI screenshots, and transparent logos to modern WebP typically reduces file size by 45% to 75% while keeping sharp edges and full transparent backgrounds intact.",
      "QuickConvert makes PNG to WebP optimization effortless and completely private. Built on native HTML5 Canvas rendering right inside your web browser, the tool pre-selects WebP automatically and converts single images or entire batches locally without transmitting proprietary brand assets, client mockups, or unreleased UI designs to any external server.",
      "With adjustable quality sliders and optional width/height resizing built into Advanced Options, web developers, bloggers, and e-commerce store owners can produce lightweight, SEO-ready WebP assets in seconds—completely free, watermark-free, and supported by every modern browser.",
    ],
    faqs: [
      {
        question: "Does PNG to WebP keep transparent backgrounds?",
        answer:
          "Yes. WebP natively supports full 8-bit alpha transparency, so transparent PNG logos, icons, and product cutouts stay completely crisp with transparent backgrounds.",
      },
      {
        question: "How much smaller are WebP files compared to PNG?",
        answer:
          "In real-world web tests, converting 1920x1080 PNG screenshots and graphics to WebP at 85–92% quality typically cuts file size by 50% to 75% with no visible loss in clarity.",
      },
      {
        question: "Are my design assets uploaded anywhere during conversion?",
        answer:
          "No. Every PNG to WebP conversion executes 100% locally in your browser's Canvas engine—your files never leave your computer.",
      },
    ],
    relatedSlugs: ["compress-image", "webp-to-jpg", "heic-to-jpg"],
  },

  "pdf-to-docx": {
    slug: "pdf-to-docx",
    title: "Free PDF to DOCX Converter Online (PDF to Word) | QuickConvert",
    metaDescription:
      "Convert PDF to editable Word DOCX documents online for free. 100% private client-side PDF to DOCX conversion in your browser with zero file uploads.",
    h1: "Convert PDF to DOCX for Free",
    subtitle:
      "Turn read-only PDF reports, resumes, and contracts into editable Microsoft Word (.docx) files locally in your browser.",
    badgeLabel: "Document Conversion • Pre-selected to DOCX",
    defaultOutputFormat: "docx",
    content: [
      "Receiving a resume, legal contract, research paper, or business proposal locked inside a PDF makes editing frustrating when you do not have the original Word document. Yet uploading sensitive resumes, tax statements, or client agreements to random cloud PDF converters exposes private personal and corporate data to external servers.",
      "QuickConvert's client-side PDF to DOCX converter eliminates that privacy risk entirely. Powered by local PDF.js text extraction and the browser-native docx builder, our tool parses your PDF pages directly inside your device's RAM and compiles a clean, editable Word (.docx) file with DOCX automatically pre-selected as the output format. Nothing is uploaded, stored, or shared.",
      "Once downloaded, your converted DOCX opens cleanly in Microsoft Word, Google Docs, and LibreOffice Writer so you can update wording, fix typos, or reuse structured paragraphs immediately—with zero subscriptions, zero email gates, and unlimited free conversions.",
    ],
    faqs: [
      {
        question: "Is it safe to convert confidential PDF contracts to Word here?",
        answer:
          "Yes. QuickConvert processes your PDF completely locally in your web browser—no document pages are uploaded to remote servers or stored in any cloud database.",
      },
      {
        question: "Will the converted DOCX file open in Microsoft Word and Google Docs?",
        answer:
          "Yes. QuickConvert outputs standard OpenXML .docx files that open and edit smoothly in Microsoft Word, Google Docs, Apple Pages, and LibreOffice.",
      },
      {
        question: "Can I also convert PDF pages to images or plain text?",
        answer:
          "Yes! Although DOCX is pre-selected on this page, you can switch the output dropdown to XLSX, PNG, JPG, or TXT at any time.",
      },
    ],
    relatedSlugs: ["docx-to-pdf", "compress-image", "png-to-webp"],
  },

  "docx-to-pdf": {
    slug: "docx-to-pdf",
    title: "Free DOCX to PDF Converter Online (Word to PDF) | QuickConvert",
    metaDescription:
      "Convert Microsoft Word DOCX files to clean, shareable PDF documents free online. 100% private client-side conversion in your browser with zero uploads.",
    h1: "Convert DOCX to PDF for Free",
    subtitle:
      "Lock in your formatting and convert Word (.docx) resumes, invoices, and essays into universal PDF files locally in seconds.",
    badgeLabel: "Document Conversion • Pre-selected to PDF",
    defaultOutputFormat: "pdf",
    content: [
      "Sending an editable Word (.docx) resume, invoice, or academic assignment often leads to broken margins, shifted fonts, or accidental edits depending on which device the recipient uses. Converting DOCX to PDF ensures your document looks identical across Windows, macOS, iPhones, Android tablets, and office printers.",
      "With QuickConvert, you never have to upload private CVs, salary letters, or business agreements to cloud servers just to create a PDF. Powered by mammoth.js and jsPDF running directly inside your browser tab, our converter automatically pre-selects PDF output, reads your Word document locally in memory, and builds a clean, portable PDF file in seconds.",
      "Because zero bytes travel over the internet, your confidential documents remain 100% private from start to finish. Drop one or multiple DOCX files into the box above and download clean PDFs immediately with no Microsoft Office license, no login, and no watermarks.",
    ],
    faqs: [
      {
        question: "Do I need Microsoft Word installed to convert DOCX to PDF?",
        answer:
          "No. QuickConvert reads .docx files natively inside Chrome, Edge, Safari, or Firefox using browser-based JavaScript libraries—no desktop Office installation is required.",
      },
      {
        question: "Are my Word resumes or invoices uploaded to your server?",
        answer:
          "No. All DOCX parsing and PDF generation run 100% locally on your own device, so sensitive personal and financial documents stay completely private.",
      },
      {
        question: "Are there any watermarks or page limits on the exported PDF?",
        answer:
          "Never. Every converted PDF is completely clean, watermark-free, and unlimited with zero account registration required.",
      },
    ],
    relatedSlugs: ["pdf-to-docx", "compress-image", "heic-to-jpg"],
  },

  "compress-image": {
    slug: "compress-image",
    title: "Free Online Image Compressor — Reduce JPG, PNG & WebP Size | QuickConvert",
    metaDescription:
      "Compress JPG, PNG, and WebP images online for free without losing visible quality. Fast 100% private client-side image compression with custom quality & resize controls.",
    h1: "Compress Images Online for Free",
    subtitle:
      "Shrink bulky JPG, PNG, and WebP photos by up to 80% for faster websites, email attachments, and forms—100% privately in your browser.",
    badgeLabel: "Image Compression • Quality Controls Ready",
    defaultOutputFormat: "jpg",
    defaultCompressMode: true,
    content: [
      "Oversized photos slow down websites, bounce back from email servers, and get rejected by job portals, university applications, and visa upload forms with strict 200KB or 1MB file limits. Reducing image size manually in heavy desktop software wastes time, while cloud compressors force you to upload personal photos and ID cards to unknown servers.",
      "QuickConvert gives you instant, 100% private browser-side image compression. The moment you drop your PNG, JPG, or WebP images above, our converter automatically opens Advanced Compression Settings with an optimized quality slider and custom pixel width/height controls so you can dial in the exact file size you need while keeping photos crisp and sharp.",
      "Every single pixel is processed locally via your browser's HTML5 Canvas engine—zero uploads, zero server queues, and instant batch downloads. Switch between JPG for universal compatibility or WebP for maximum web compression and lightning-fast Core Web Vitals.",
    ],
    faqs: [
      {
        question: "How much can I compress a JPG or PNG image without ruining quality?",
        answer:
          "Setting the quality slider between 70% and 82%—or converting large PNGs to WebP/JPG—typically reduces file size by 60% to 85% while keeping photos visually indistinguishable to the human eye.",
      },
      {
        question: "Can I resize image dimensions while compressing?",
        answer:
          "Yes. In the pre-opened Advanced Settings panel, enter a target width or height (for example, 1280px wide) to shrink both pixel dimensions and file size in one pass.",
      },
      {
        question: "Is my private ID card or personal photo uploaded anywhere?",
        answer:
          "No. Compression runs 100% inside your own browser tab with zero server uploads, making it completely safe for passports, IDs, and private photography.",
      },
    ],
    relatedSlugs: ["png-to-webp", "webp-to-jpg", "heic-to-jpg"],
  },

  "compress-video": {
    slug: "compress-video",
    title: "Free Video Compressor Online — Shrink MP4 Under 25MB | QuickConvert",
    metaDescription:
      "Compress MP4, MOV, and WebM videos online for free without losing quality or adding watermarks. Shrink large clips under 25MB locally in your browser with zero uploads.",
    h1: "Compress Video Online for Free",
    subtitle:
      "Shrink oversized 4K and 1080p MP4, MOV, or WebM videos for Gmail, Discord, WhatsApp, and web uploads—100% offline in your browser.",
    badgeLabel: "Video Compression • Bitrate & Scale Ready",
    defaultOutputFormat: "mp4",
    defaultCompressMode: true,
    content: [
      "Trying to send a crisp 1080p or 4K smartphone video through Gmail (25MB limit), Discord, WhatsApp, or Slack almost always ends with a frustrating file-size error. Uploading a 300MB video to a cloud compression website can take 15 minutes just to transfer—only to hand you back a blurry file stamped with a giant watermark.",
      "QuickConvert compresses videos directly on your own computer using local FFmpeg WebAssembly. Your raw footage never leaves your device, so private family videos, screen recordings, and unreleased client edits stay 100% secure. Advanced Compression Settings open automatically when you add a clip, allowing you to lower resolution (e.g., 1080p to 720p or 480p), set a clean H.264 target bitrate, or trim unnecessary footage from the start and end.",
      "The result is a lightweight, universal MP4 file that plays smoothly on every phone and browser—with zero upload wait times, zero watermarks, and zero file-count paywalls.",
    ],
    faqs: [
      {
        question: "How do I compress a video under 25MB for Gmail or Discord?",
        answer:
          "Drop your video above, keep MP4 selected, choose 720p or 480p resolution in Advanced Options with a 2M bitrate (or trim extra seconds), and click Convert for an instant lightweight MP4.",
      },
      {
        question: "Will compressing a video add a watermark or upload my clip?",
        answer:
          "No. FFmpeg WebAssembly runs 100% locally inside your web browser—your video is never uploaded to a server and zero watermarks are ever added.",
      },
      {
        question: "Which video formats can I compress here?",
        answer:
          "You can compress MP4, MOV, WebM, MKV, AVI, M4V, and FLV videos into clean, space-saving H.264 MP4 or WebM exports.",
      },
    ],
    relatedSlugs: ["mov-to-mp4", "mp4-to-mp3", "video-to-gif"],
  },

  "mov-to-mp4": {
    slug: "mov-to-mp4",
    title: "Free MOV to MP4 Converter Online (iPhone & Mac Video) | QuickConvert",
    metaDescription:
      "Convert Apple QuickTime MOV videos to universal MP4 online for free. Fast 100% private client-side MOV to MP4 conversion with FFmpeg WASM and zero uploads.",
    h1: "Convert MOV to MP4 for Free",
    subtitle:
      "Turn iPhone, iPad, and Mac QuickTime (.mov) videos into universal H.264 MP4 files that play smoothly on Windows, Android, and every social platform.",
    badgeLabel: "Video Conversion • Pre-selected to MP4",
    defaultOutputFormat: "mp4",
    content: [
      "Apple devices record screen captures and camera clips in the QuickTime MOV format, which often causes playback glitches, missing audio, or upload errors on Windows 11 media players, Android phones, PowerPoint presentations, and web portals. Converting MOV to universal H.264 MP4 solves compatibility issues immediately while often cutting file size dramatically.",
      "Traditional online MOV converters force you to upload massive raw camera clips over slow Wi-Fi and wait in server queues. QuickConvert runs FFmpeg WebAssembly right inside your web browser with MP4 automatically pre-selected, converting your MOV footage locally on your own hardware so private videos never leave your device.",
      "You can also scale down 4K iPhone recordings to 1080p or 720p, set a web-friendly bitrate, or trim the clip before exporting—all completely free with zero watermarks, zero sign-ups, and instant local downloads.",
    ],
    faqs: [
      {
        question: "Why won't my iPhone MOV video play on Windows or Android?",
        answer:
          "Apple MOV containers frequently use codecs or wrapper flags that Windows Media Player and older Android apps struggle to decode. Converting to standard H.264 MP4 guarantees universal playback everywhere.",
      },
      {
        question: "Are my MOV videos uploaded to an online server?",
        answer:
          "No. QuickConvert uses client-side FFmpeg WebAssembly, so your MOV files stay 100% private inside your own browser memory from start to finish.",
      },
      {
        question: "Does converting MOV to MP4 keep original resolution and audio?",
        answer:
          "Yes. Resolution defaults to Original so your video stays sharp with synced audio, while Advanced Options let you downscale or trim if you also want a smaller file size.",
      },
    ],
    relatedSlugs: ["compress-video", "mp4-to-mp3", "video-to-gif"],
  },

  "webp-to-jpg": {
    slug: "webp-to-jpg",
    title: "Free WebP to JPG Converter Online (Instant Batch) | QuickConvert",
    metaDescription:
      "Convert WebP images to standard JPG online for free in seconds. Batch convert WebP to JPEG locally inside your browser with 100% privacy and zero server uploads.",
    h1: "Convert WebP to JPG for Free",
    subtitle:
      "Turn saved .webp web images into universal JPG files that open cleanly in Photoshop, Word, PowerPoint, Windows Photos, and every upload form.",
    badgeLabel: "Image Conversion • Pre-selected to JPG",
    defaultOutputFormat: "jpg",
    content: [
      "Modern websites serve almost all images in Google's WebP format to load pages faster. When you right-click and save an image from the web, however, that .webp file frequently refuses to open in older versions of Photoshop, Microsoft Word, PowerPoint, video editors, or marketplace upload forms that strictly require JPG or PNG files.",
      "QuickConvert turns any WebP image into a clean, high-resolution JPG in under a second—completely locally inside your web browser. JPG is automatically pre-selected when you drop one or dozens of WebP files into the dropzone above, and your browser's native HTML5 Canvas converts everything without uploading a single image to external servers.",
      "Want to control exact file size or resize dimensions at the same time? Expand Advanced Options to fine-tune JPG quality (up to 100%) or set custom pixel widths, then download crisp, universally compatible JPGs with zero watermarks and zero limits.",
    ],
    faqs: [
      {
        question: "Can I convert multiple WebP images to JPG in one batch?",
        answer:
          "Yes. Select or drag as many .webp files as you want into the dropzone above and click Convert All to transform the entire batch into JPGs locally.",
      },
      {
        question: "Does WebP to JPG conversion upload my images to the cloud?",
        answer:
          "No. Everything runs locally inside your browser's Canvas engine—your files stay 100% private on your computer or smartphone.",
      },
      {
        question: "What happens if my WebP image has a transparent background?",
        answer:
          "Because JPG does not support transparency, transparent areas are cleanly rendered onto a crisp background—or you can switch the output dropdown to PNG to preserve full transparency.",
      },
    ],
    relatedSlugs: ["heic-to-jpg", "png-to-webp", "compress-image"],
  },

  "video-to-gif": {
    slug: "video-to-gif",
    title: "Free Video to GIF Converter Online (No Watermark) | QuickConvert",
    metaDescription:
      "Convert MP4, MOV, or WebM video clips into smooth animated GIFs online for free. 100% private client-side FFmpeg conversion with trim controls and zero watermarks.",
    h1: "Convert Video to GIF for Free",
    subtitle:
      "Turn MP4, MOV, or WebM moments into smooth, shareable animated GIFs directly in your browser—zero watermarks and zero uploads.",
    badgeLabel: "GIF Maker • Pre-selected to GIF",
    defaultOutputFormat: "gif",
    content: [
      "Animated GIFs are the universal language of Discord servers, Slack channels, GitHub pull requests, tutorials, and social media reactions—they loop automatically everywhere without requiring a video player or sound. Unfortunately, most online video-to-GIF makers stamp ugly logos in the corner, compress colors into muddy pixels, and force you to upload private screen recordings to remote servers.",
      "QuickConvert makes turning any video clip into a crisp animated GIF completely private and watermark-free. With GIF automatically pre-selected as your target format, our browser-local FFmpeg WebAssembly engine converts MP4, MOV, WebM, MKV, or AVI files directly on your own device with zero server uploads.",
      "Use Advanced Options to trim the exact start and end timestamps of the moment you want to loop and choose a clean resolution so your GIF stays lightweight and snappy. For additional frame-rate (FPS) and custom width sliders, you can also explore our dedicated Video to GIF Studio anytime.",
    ],
    faqs: [
      {
        question: "Does this video to GIF converter add a watermark?",
        answer:
          "Never. Every animated GIF you create is 100% clean and watermark-free, with no account registration or paid upgrade required.",
      },
      {
        question: "How can I turn only 5 seconds of a long video into a GIF?",
        answer:
          "Open Advanced Options on your queued video and enter the exact Start Time and End Time (for example, 00:00:10 to 00:00:15) so FFmpeg converts just that short clip into a smooth looping GIF.",
      },
      {
        question: "Are my screen recordings or personal videos uploaded anywhere?",
        answer:
          "No. All video decoding and GIF encoding run 100% locally inside your browser using FFmpeg WebAssembly—your videos never leave your device.",
      },
    ],
    relatedSlugs: ["compress-video", "mov-to-mp4", "mp4-to-mp3"],
  },
};

export const CONVERT_PAGE_SLUGS = Object.keys(CONVERT_PAGES_DATA);

export function getConvertPageBySlug(slug: string): ConvertPageData | undefined {
  return CONVERT_PAGES_DATA[slug];
}
