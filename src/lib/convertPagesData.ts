export interface ConvertFaqItem {
  question: string;
  answer: string;
}

export interface ConvertStepItem {
  title: string;
  detail: string;
}

export interface ConvertPageData {
  slug: string;
  title: string;
  metaDescription: string;
  h1: string;
  subtitle: string;
  howToHeading: string;
  howToSteps: [ConvertStepItem, ConvertStepItem, ConvertStepItem];
  tipsHeading?: string;
  tipsBullets?: string[];
  content: string[];
  faqs: ConvertFaqItem[];
  defaultOutputFormat: "mp3" | "jpg" | "webp" | "docx" | "pdf" | "mp4" | "gif";
  defaultCompressMode?: boolean;
  badgeLabel: string;
  uniqueIntro: string;
  disclaimerNote?: string;
  blogGuideUrl: string;
  blogGuideTitle: string;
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
    uniqueIntro:
      "Extract high-quality audio from your videos instantly. Turn lectures, interviews, and music clips into portable MP3 files right in your browser.",
    defaultOutputFormat: "mp3",
    howToHeading: "How to Convert MP4 to MP3 Online",
    howToSteps: [
      {
        title: "Upload Your MP4 Video",
        detail:
          "Drag and drop one or multiple MP4 video files into the converter above. Your video stays completely on your own device.",
      },
      {
        title: "Confirm MP3 Format & Bitrate",
        detail:
          "MP3 is pre-selected automatically. Open Advanced Options if you want to set 128k, 192k, or 320k bitrate or trim exact timestamps.",
      },
      {
        title: "Convert & Download Locally",
        detail:
          "Click Convert to extract the MP3 audio track locally via FFmpeg WebAssembly, then save your finished file instantly.",
      },
    ],
    content: [
      "Extracting clean, portable audio from an MP4 video is one of the most common daily tasks for students, podcasters, YouTube creators, journalists, and remote professionals. Whether you want to listen back to a recorded university lecture during your commute, pull a podcast interview track out of a Zoom recording, isolate a voice memo from smartphone footage, or repurpose video dialogue into an audio clip, converting MP4 to MP3 cuts file size by up to 90% while making the audio playable on every phone, car stereo, smart speaker, and media player on earth.",
      "The biggest problem with traditional online MP4 to MP3 websites is how they handle your files behind the scenes. Nearly every legacy converter requires you to upload a multi-hundred-megabyte video file across your home internet connection to a remote cloud server, wait in an unpredictable processing queue, sit through pop-up ads, and hope the site deletes your recording afterward. If your video contains confidential business meetings, legal interviews, personal family memories, or unreleased YouTube creator footage, sending raw video to a third-party server creates an unnecessary privacy risk and wastes valuable minutes waiting for slow uploads.",
      "QuickConvert takes a fundamentally faster, safer approach using modern FFmpeg WebAssembly running directly inside your own web browser. The moment you land on this page and drop an MP4 video into the converter above, MP3 is automatically pre-selected as the target output format. Instead of uploading your video to our servers, your browser loads the lightweight FFmpeg engine on demand and extracts the audio stream strictly inside your device's local memory. Zero bytes of your footage ever cross the network, and all temporary workspace data clears cleanly the moment you close the browser tab.",
      "Beyond complete zero-upload privacy, you also retain full technical control over your exported MP3 file. Open the Advanced Settings drawer on any queued video to choose your preferred audio bitrate—128kbps for lightweight voice lectures, 192kbps for balanced podcasts, or 320kbps for maximum studio clarity. Need only a specific 45-second highlight from a one-hour webinar? Enter your exact Start Time and End Time in the Trim fields so QuickConvert extracts just the clip you need without forcing you to open a heavy desktop audio editor.",
      "Because QuickConvert processes everything on your own hardware, there are no artificial file-count paywalls, no daily conversion caps, no forced account sign-ups, and no watermarks. Drop one MP4 or batch-convert an entire folder of videos into crisp MP3 tracks in seconds—completely free and 100% private.",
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
    blogGuideUrl: "/blog/how-to-convert-mp4-to-mp3-for-free",
    blogGuideTitle: "How to Convert MP4 to MP3 for Free (Bitrate & Privacy Guide)",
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
    uniqueIntro:
      "Convert Apple photos to universal JPGs without losing quality. Make iPhone HEIC snapshots ready for Windows, Android, and web upload portals in seconds.",
    defaultOutputFormat: "jpg",
    howToHeading: "How to Convert HEIC to JPG Online",
    howToSteps: [
      {
        title: "Select Your HEIC Photos",
        detail:
          "Drag and drop one or a full batch of iPhone .heic or .heif images into the dropzone above.",
      },
      {
        title: "Verify JPG Format & Quality",
        detail:
          "JPG is pre-selected automatically. Optionally expand Advanced Options to adjust JPG quality or resize pixel dimensions.",
      },
      {
        title: "Download Universal JPG Files",
        detail:
          "Click Convert to transform every photo locally inside your browser and download standard JPG files immediately.",
      },
    ],
    content: [
      "Since iOS 11, Apple iPhones and iPads save camera photos in the HEIC (High Efficiency Image Container) format by default. While HEIC uses modern HEVC compression to save valuable iPhone storage space, it constantly causes compatibility headaches the moment those photos leave the Apple ecosystem. Transfer an iPhone photo to a Windows 10 or Windows 11 PC and Windows Photos often demands a paid Microsoft Store codec extension. Try uploading a HEIC picture of your passport, ID card, receipt, or product photo to a government visa portal, banking app, university form, or e-commerce marketplace, and the form immediately rejects the file and asks for a standard JPG or JPEG.",
      "When you search online for a quick HEIC to JPG converter, almost every top result uploads your personal photos to remote third-party servers for conversion. That is a serious privacy concern whenever you are converting family portraits, medical documents, driver's licenses, bank statements, or private client work. Even when a cloud site promises automatic deletion after an hour, your sensitive images have still traveled across the internet and landed on someone else's hard drive.",
      "QuickConvert solves the HEIC compatibility problem with 100% private client-side conversion right inside your web browser. When you open this page, JPG is automatically pre-selected as the output format. Drop a single iPhone photo or an entire vacation batch into the dropzone above, and your browser decodes and converts every image locally inside your own device's memory. Zero image bytes are uploaded to any server, no account registration is required, and no watermarks are ever stamped onto your pictures.",
      "Our converter also makes it effortless to meet strict website upload limits in the same step. Many passport portals, job application sites, and real-estate listing tools require JPG files under 500KB or 1MB and cap image widths at 1920px or 1280px. Simply expand Advanced Settings on any queued image to dial in the exact JPG quality percentage (from 1 to 100) and optional target width or height. Your converted JPG retains sharp color accuracy and clean detail while fitting comfortably inside email attachments and online upload forms.",
      "Whether you are fixing stubborn iPhone photos on Windows 11, preparing product listings for Amazon or Etsy, or sharing snapshots with friends on Android devices, QuickConvert turns HEIC files into universally compatible JPGs in seconds—completely free, unlimited, and strictly private on your device.",
      "Pro tip for iPhone photographers: if you regularly transfer photos to a Windows PC, batch-converting HEIC to JPG at 90% quality keeps crisp skin tones, sharp text on receipts, and balanced file sizes while ensuring instant compatibility with Microsoft Word, PowerPoint, Photoshop, and online print shops without installing paid third-party Windows extensions.",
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
    blogGuideUrl: "/blog/why-is-my-iphone-photo-heic-and-how-to-convert-to-jpg-free",
    blogGuideTitle: "Why Is My iPhone Photo HEIC and How to Convert to JPG Free",
    relatedSlugs: ["webp-to-jpg", "compress-image", "png-to-webp"],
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
    uniqueIntro:
      "Shrink heavy PNG graphics into lightweight WebP images built for fast websites. Cut page load times and improve Core Web Vitals while keeping crisp visuals.",
    defaultOutputFormat: "webp",
    howToHeading: "How to Convert PNG to WebP Online",
    howToSteps: [
      {
        title: "Drop Your PNG Images",
        detail:
          "Upload one or dozens of PNG screenshots, logos, or transparent graphics into the dropzone above.",
      },
      {
        title: "Keep WebP Selected & Tune Quality",
        detail:
          "WebP is automatically pre-selected. Open Advanced Options to adjust quality (80–92% is ideal) or resize width/height.",
      },
      {
        title: "Download Lightweight WebP Assets",
        detail:
          "Click Convert to encode crisp, transparent WebP images directly in your browser for instant website deployment.",
      },
    ],
    content: [
      "Uncompressed PNG images are one of the top culprits behind sluggish web pages, failed Google PageSpeed Insights audits, and poor Largest Contentful Paint (LCP) Core Web Vitals scores. A single 1920x1080 dashboard screenshot, hero banner, or e-commerce product cutout saved as PNG routinely weighs between 800KB and 3MB—forcing mobile visitors on cellular connections to wait several extra seconds before the page finishes painting. Converting those PNG files to Google's modern WebP format routinely slashes file weight by 50% to 75% while preserving crisp typography, vibrant gradients, and full alpha transparency.",
      "Unlike older image formats such as JPG—which destroy transparent backgrounds by filling them with a solid white or black box—WebP natively supports full 8-bit alpha channel transparency alongside far superior compression math. That makes WebP the universal gold standard for SaaS landing pages, WordPress blogs, Shopify storefronts, Next.js web apps, and online portfolios. Every modern browser including Chrome, Safari, Edge, Firefox, and mobile iOS/Android webviews supports WebP natively, and Google Search explicitly recommends serving next-gen formats like WebP to improve crawl efficiency and user experience.",
      "With QuickConvert, optimizing your site's PNG assets is both instantaneous and 100% private. Many developers and agency designers hesitate to upload unreleased client mockups, proprietary UI screenshots, or paid brand logos to cloud image optimization sites. QuickConvert eliminates that security risk completely by executing every PNG to WebP conversion inside your browser's native HTML5 Canvas engine. Your design files never touch an external server, no cookies track your assets, and there are zero upload bottlenecks even when converting dozens of high-resolution screenshots at once.",
      "WebP is automatically pre-selected on this page so your workflow takes just two clicks. Want even tighter file-size budgets for hero banners or blog thumbnails? Expand Advanced Settings on any queued image to dial in the exact quality slider (85% delivers nearly lossless visual clarity at a fraction of the bytes) and optionally resize oversized 4K screenshots down to exact web dimensions like 1200px or 800px wide before encoding.",
      "Skip bloated desktop plugins, paid CDN image plans, and daily conversion limits. Drop your PNG images above and export crisp, SEO-ready, transparent WebP files locally in seconds—completely free and watermark-free.",
      "For maximum SEO performance on blog posts and landing pages, pair your PNG-to-WebP conversion with responsive sizing: resize wide desktop hero banners to 1200px or 1600px width at 85% quality, and keep article inline illustrations under 80KB. Doing both inside QuickConvert before publishing eliminates Lighthouse 'Serve images in next-gen formats' and 'Properly size images' warnings on the very first deploy, helping your pages rank faster and load smoothly on budget mobile devices.",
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
    blogGuideUrl: "/blog/png-vs-jpg-vs-webp-vs-avif-image-formats-explained",
    blogGuideTitle: "PNG vs. JPG vs. WebP vs. AVIF: Image Formats Explained",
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
    uniqueIntro:
      "Turn text-based PDFs into editable Word documents without installing desktop software. Quickly extract paragraphs and headings into a clean DOCX file.",
    disclaimerNote:
      "Text-based PDFs work best. Scanned PDFs, complex layouts, tables, and images may not retain their formatting.",
    defaultOutputFormat: "docx",
    howToHeading: "How to Convert PDF to Word (DOCX)",
    howToSteps: [
      {
        title: "Upload Your PDF Document",
        detail:
          "Drag and drop your PDF resume, report, or contract into the converter box above with zero server upload.",
      },
      {
        title: "Confirm Word (DOCX) Output",
        detail:
          "Word (DOCX) is automatically pre-selected as the target format—you can also switch to XLSX, PNG, JPG, or TXT anytime.",
      },
      {
        title: "Download Your Editable DOCX",
        detail:
          "Click Convert to parse the PDF locally in your browser and immediately download a clean Microsoft Word (.docx) file.",
      },
    ],
    content: [
      "PDF files are wonderful for sharing finalized documents, but they become an immediate roadblock the moment you need to update an outdated resume, revise clauses in a client contract, fix typos in a university thesis, or reuse sections from a quarterly business report when you no longer have the original Word file. Copying and pasting text manually out of a PDF viewer almost always breaks paragraph flow, inserts awkward hard line breaks in the middle of sentences, and turns clean reports into an unformatted mess.",
      "Unfortunately, almost every mainstream online PDF to Word converter requires uploading your document to a remote cloud server—and then locks your converted download behind a free-trial credit card wall or limits you to two documents per day. Worse still, uploading personal CVs containing your home address and phone number, legal agreements under NDA, medical records, or corporate financial statements to third-party servers violates basic data privacy and workplace compliance rules.",
      "QuickConvert removes both paywalls and privacy risks by converting PDF to DOCX 100% locally inside your web browser. Powered by client-side PDF.js text extraction paired with a browser-native OpenXML docx generator, our tool reads your PDF pages strictly inside your own computer's or smartphone's RAM. Not a single page, paragraph, or word is transmitted to our servers. When you land on this page, Word (DOCX) is pre-selected automatically so you can drop your PDF and start converting in one click.",
      "Once downloaded, your converted .docx file opens seamlessly in Microsoft Word, Google Docs, Apple Pages, and LibreOffice Writer, letting you edit wording, update formatting, adjust headings, and collaborate with colleagues immediately. Need more flexibility from the same PDF? Because QuickConvert is a full local PDF studio, you can switch the output dropdown right inside the queue to extract structured tables into Excel (XLSX), save individual PDF pages as sharp PNG or JPG images, or export clean plain text (TXT) without leaving the page.",
      "Whether you are updating a job application late at night, editing research notes, or preparing a client proposal under strict confidentiality, QuickConvert gives you fast, unlimited, watermark-free PDF to DOCX conversion that stays 100% private on your own device.",
      "Keep in mind that text-based PDFs exported from Word, Google Docs, or design software convert cleanest into editable paragraphs because every character is stored as selectable text inside the PDF layer. If you are working with multi-page reports, QuickConvert processes each page sequentially right inside your browser tab without timing out or truncating long documents, giving you a clean starting point for instant editing in Word or Google Docs.",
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
    blogGuideUrl: "/blog/how-to-convert-pdf-to-word-docx-and-editable-text-for-free-online",
    blogGuideTitle: "How to Convert PDF to Word (DOCX) and Editable Text for Free",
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
    uniqueIntro:
      "Convert Word documents into clean, share-ready PDFs that preserve consistent presentation across devices. Ideal for resumes, invoices, and formal submissions.",
    defaultOutputFormat: "pdf",
    howToHeading: "How to Convert Word (DOCX) to PDF",
    howToSteps: [
      {
        title: "Upload Your DOCX File",
        detail:
          "Drag and drop one or multiple Microsoft Word (.docx) or text files into the local converter box above.",
      },
      {
        title: "Keep PDF Selected",
        detail:
          "PDF is pre-selected automatically so your Word document is ready to export as a clean, locked PDF immediately.",
      },
      {
        title: "Convert & Save Instantly",
        detail:
          "Click Convert to generate your portable PDF inside browser memory and download it with zero uploads or watermarks.",
      },
    ],
    content: [
      "Sending an editable Microsoft Word (.docx) file directly to a hiring manager, university professor, government office, or freelance client is risky. Different computers have different fonts installed, mobile document viewers reflow margins unpredictably, and recipients can accidentally edit or delete lines while scrolling. Converting DOCX to PDF locks your text and layout into a clean, universally readable document that looks consistent on Windows, macOS, Linux, iPhones, Android tablets, and office printers.",
      "Many people assume they need a paid Microsoft 365 subscription or desktop Word installation to export a PDF—or they turn to free online Word-to-PDF websites that upload private documents to unknown cloud servers. If your DOCX file is a resume with your personal contact details, a client invoice with banking details, an employment offer letter, or an unpublished manuscript, sending it over the internet to an outside conversion server creates needless privacy exposure.",
      "QuickConvert lets you convert DOCX to PDF 100% privately right inside Chrome, Edge, Safari, or Firefox—no Microsoft Word license and no server uploads required. Powered by browser-local mammoth.js parsing and jsPDF document generation, every file is read and converted strictly inside your own device's memory. When you drop a .docx file above, PDF is pre-selected automatically, and zero bytes of your text ever leave your computer or phone.",
      "Because all processing executes on your own device rather than on rate-limited cloud servers, conversions finish in moments with zero upload queues, zero file-count paywalls, zero email sign-ups, and zero promotional watermarks stamped across your pages. You can even drag and drop multiple Word documents at once to batch-convert an entire folder of essays, reports, or client invoices into ready-to-send PDFs in a single pass.",
      "Need to combine multiple exported PDFs into one final packet afterward? QuickConvert's local Merge PDF tool works right alongside this converter—giving students, freelancers, and office teams a complete, privacy-first browser document suite completely free of charge.",
      "Before sending an important job application or client contract, always open the downloaded PDF once in your browser tab to verify headings, bullet lists, and page breaks look crisp from page one to the final signature block. Because QuickConvert generates standard PDF files locally in seconds with zero branding stamps, your resumes, academic essays, business proposals, and receipts are ready to email, print, or upload to applicant tracking systems immediately—even when working offline or on a locked work laptop where installing desktop software is restricted. Every exported PDF stays 100% private on your device from start to finish.",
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
    blogGuideUrl: "/blog/how-to-convert-pdf-to-word-docx-and-editable-text-for-free-online",
    blogGuideTitle: "How to Convert PDF & Word (DOCX) Documents Privately Online",
    relatedSlugs: ["pdf-to-docx", "compress-image", "heic-to-jpg"],
  },

  "compress-image": {
    slug: "compress-image",
    title: "Free Image Compressor - Reduce Image Size Online | QuickConvert",
    metaDescription:
      "Compress JPG, PNG, and WebP images online for free without losing visible quality. Reduce image file size locally in your browser with 100% privacy and zero uploads.",
    h1: "Compress Images Online for Free",
    subtitle:
      "Shrink bulky JPG, PNG, and WebP photos by up to 80% for faster websites, email attachments, and upload forms—100% privately in your browser.",
    badgeLabel: "Image Compression • Quality & Resize Ready",
    uniqueIntro:
      "Reduce oversized JPG, PNG, and WebP file sizes to meet strict upload limits and speed up web pages. Tune quality and pixel dimensions in one step.",
    defaultOutputFormat: "jpg",
    defaultCompressMode: true,
    howToHeading: "How to Compress an Image Online",
    howToSteps: [
      {
        title: "Upload Your Images",
        detail:
          "Drag and drop one or multiple JPG, PNG, WebP, or HEIC images into the local compressor dropzone above.",
      },
      {
        title: "Adjust Quality & Dimensions",
        detail:
          "Advanced Compression Settings open automatically—dial in the quality slider (70–82% is ideal), pick JPG or WebP, or set a target width.",
      },
      {
        title: "Compress & Download Locally",
        detail:
          "Click Convert to shrink every photo locally in your browser and download crisp, lightweight images immediately.",
      },
    ],
    content: [
      "Modern smartphones and DSLR cameras capture stunning high-resolution photos—often 4MB to 12MB per image—which immediately become a headache the moment you try to use them online. Heavy unoptimized images wreck website loading speeds and Google Core Web Vitals, bounce back from email attachment size limits, and trigger instant rejection errors on visa portals, scholarship applications, job boards, and government ID upload forms that strictly cap images at 200KB, 500KB, or 1MB.",
      "Opening heavy desktop software like Photoshop just to shrink a few photos wastes valuable time, while typical online image compressors force you to upload personal photographs, passport scans, receipts, or proprietary product photography to remote third-party servers. Worse still, many cloud compression sites impose strict 20-image daily limits, shrink dimensions without asking, or require paid accounts to unlock batch downloads.",
      "QuickConvert's Free Image Compressor gives you fast, surgical file-size reduction 100% privately inside your web browser. Using your browser's native HTML5 Canvas engine, every single pixel is compressed and re-encoded strictly on your own device—meaning zero bytes ever leave your computer or smartphone. The moment you drop your images into the tool above, Advanced Compression Settings automatically expand with a preset balanced quality level (78%) and optional pixel width and height fields so you can shrink both file weight and resolution in one effortless step.",
      "You also get total format flexibility right inside the same workspace. Keep JPG selected when uploading photos to government forms, email attachments, or marketplaces that demand universal compatibility. Or switch the output dropdown to WebP when optimizing blog banners, Shopify product photos, or landing page heroes—cutting file sizes by 65% to 85% while keeping edges, skin tones, and product details crisp and sharp for mobile and desktop visitors.",
      "Whether you are compressing a single passport photo under 200KB, shrinking 30 e-commerce product shots for faster storefront SEO, or trimming high-res screenshots before emailing a client, QuickConvert handles single and batch image compression completely free with zero uploads, zero watermarks, and instant local downloads. You can also access our full Universal File Converter anytime to convert documents, audio, and videos in the same private browser studio.",
      "As a quick practical rule of thumb for web and mobile publishing: set image quality to 75–80% and cap maximum width at 1600px for full-width hero photos, 1000px for blog post graphics, and 800px for email newsletters or online application forms. That simple two-step combination routinely reduces a 5MB smartphone photo down to 120KB–250KB while keeping textures, colors, and small text crystal clear on Retina displays.",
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
    blogGuideUrl: "/blog/png-vs-jpg-vs-webp-vs-avif-image-formats-explained",
    blogGuideTitle: "PNG vs. JPG vs. WebP vs. AVIF: Image Compression & Formats Guide",
    relatedSlugs: ["png-to-webp", "webp-to-jpg", "heic-to-jpg"],
  },

  "compress-video": {
    slug: "compress-video",
    title: "Free Video Compressor Online - Shrink MP4 | QuickConvert",
    metaDescription:
      "Compress MP4, MOV, and WebM videos online for free without losing quality or adding watermarks. Shrink large clips under 25MB locally in your browser with zero uploads.",
    h1: "Compress Video Online for Free",
    subtitle:
      "Shrink oversized 4K and 1080p MP4, MOV, or WebM videos for Gmail, Discord, WhatsApp, and web uploads—100% offline in your browser.",
    badgeLabel: "Video Compression • Bitrate & Scale Ready",
    uniqueIntro:
      "Shrink large 4K and 1080p MP4 videos to fit email, WhatsApp, and Discord size limits. Balance resolution and bitrate for smooth, clear playback.",
    defaultOutputFormat: "mp4",
    defaultCompressMode: true,
    howToHeading: "How to Compress a Video Without Losing Quality",
    howToSteps: [
      {
        title: "Drop Your Video File",
        detail:
          "Add any MP4, MOV, WebM, MKV, or AVI clip into the converter box above—zero server upload wait time.",
      },
      {
        title: "Pick Resolution & Bitrate",
        detail:
          "Advanced Compression Settings open automatically with MP4 pre-selected. Choose 1080p, 720p, or 480p and set a clean bitrate or trim range.",
      },
      {
        title: "Compress & Download MP4",
        detail:
          "Click Convert to compress locally with FFmpeg WebAssembly and download a crisp, watermark-free MP4 under 25MB.",
      },
    ],
    content: [
      "Modern smartphones, action cameras, and OBS screen recorders shoot crisp 4K and 60fps 1080p video—meaning even a 30-second clip can easily balloon past 100MB to 300MB. The moment you try to share that recording via Gmail (25MB attachment limit), Outlook (20MB cap), WhatsApp (16MB inline video limit), Discord free tier (10MB cap), or Slack, you hit a brick wall. Turning to traditional online video compression websites usually feels even worse: uploading a 250MB clip on standard home Wi-Fi takes 10 to 15 minutes before compression even begins, only for the site to return a blurry video with a giant corner watermark unless you pay for a monthly subscription.",
      "QuickConvert flips that entire experience upside down by running FFmpeg WebAssembly directly inside your own web browser. Because compression runs locally on your own computer or phone, there is zero upload delay—processing starts immediately the second you click Convert. Just as importantly, your private family videos, screen recordings showing internal dashboards, client review drafts, and unreleased YouTube edits never leave your device, guaranteeing 100% end-to-end privacy.",
      "The secret to compressing video without turning it into a blocky, pixelated mess is pairing the right resolution with the right bitrate. When you drop a video on this page, MP4 (H.264 Universal) is automatically pre-selected and Advanced Compression Settings open right away. Downscaling a massive 4K phone clip to clean 1080p or 720p at a balanced 2 Mbps H.264 bitrate routinely shrinks file weight by 70% to 90% while keeping faces, colors, and on-screen UI text razor-sharp on phones and laptops.",
      "You can also combine compression with precision trimming right inside the same panel. Cutting 10 seconds of dead air off the beginning and end of a 40-second recording frees up 25% more file-size budget for the actual footage you care about—making it effortless to slip a crisp video comfortably beneath Gmail's 25MB limit or Discord's 10MB cap without paying for Nitro or cloud storage links.",
      "With zero watermarks, zero account walls, zero file-count paywalls, and full support for MP4, MOV, WebM, MKV, and AVI inputs, QuickConvert is the fastest, safest way to compress videos online completely free.",
      "For best results on longer 2-to-5-minute recordings, close extra heavy browser tabs while FFmpeg WebAssembly encodes your clip so your computer's CPU finishes quickly. Use 720p at 2 Mbps when targeting WhatsApp's 16MB or Gmail's 25MB limit, and choose 480p when squeezing longer clips under Discord's strict 10MB cap—giving you smooth motion and crisp dialogue without paying for monthly compression subscriptions.",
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
    blogGuideUrl: "/blog/how-to-compress-video-files-for-free-without-losing-quality",
    blogGuideTitle: "How to Compress Video Files for Free Without Losing Quality",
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
    uniqueIntro:
      "Convert Apple QuickTime MOV recordings into universally compatible MP4 videos. Make iPhone and Mac clips play cleanly on Windows, Android, and web players.",
    defaultOutputFormat: "mp4",
    howToHeading: "How to Convert MOV to MP4 Online",
    howToSteps: [
      {
        title: "Add Your MOV Video",
        detail:
          "Drag and drop any Apple QuickTime .mov clip from your iPhone, iPad, or Mac into the box above.",
      },
      {
        title: "Keep MP4 Selected & Customize",
        detail:
          "MP4 (H.264 Universal) is automatically pre-selected. Optionally open Advanced Options to downscale 4K or trim timestamps.",
      },
      {
        title: "Convert & Download Locally",
        detail:
          "Click Convert to transcode MOV to MP4 privately in your browser using FFmpeg WebAssembly and save immediately.",
      },
    ],
    content: [
      "Apple iPhones, iPads, and macOS QuickTime Screen Recorder save video files inside the QuickTime .MOV container by default. While MOV files play smoothly inside Apple's own ecosystem, they frequently cause black screens, missing audio tracks, codec errors, or outright upload rejections the moment you transfer them to Windows 10/11 PCs, Android smartphones, Microsoft PowerPoint slides, learning management systems, or older smart TVs. Converting MOV to universal H.264 MP4 eliminates playback errors across every operating system and website while often cutting file size dramatically.",
      "Most online MOV converters force you to upload huge raw camera files over slow internet connections to external servers—a painful wait when a single 60-second iPhone clip weighs 150MB or more. Worse, uploading personal family videos, confidential client screen recordings, or unreleased product demos to cloud servers puts private footage outside your control and frequently results in watermarked exports or frustrating 100MB free-tier file caps.",
      "QuickConvert converts MOV to MP4 100% locally inside your own web browser using on-demand FFmpeg WebAssembly. The moment you drop your .mov file into the converter above, MP4 (H.264 Universal) is automatically pre-selected as the output format. Your browser loads FFmpeg on demand and transcodes the video right inside local device memory—meaning zero bytes are ever uploaded to a remote server, processing starts immediately without upload queues, and your footage stays strictly private from start to finish.",
      "Need to make a massive 4K iPhone recording easier to share at the same time? Expand Advanced Settings on your queued MOV clip to downscale from 4K to crisp 1080p or 720p, pick a web-friendly bitrate, or enter exact Start and End timestamps to trim away awkward pauses before exporting. You can also switch the output format to MP3 if you only need the spoken audio track, or GIF if you want a short looping preview.",
      "Whether you are sending an iPhone video to a Windows coworker, embedding a Mac screen capture inside PowerPoint, or uploading footage to YouTube, LinkedIn, or TikTok, QuickConvert produces clean, universal, watermark-free MP4 files completely free with zero sign-up.",
      "If your iPhone records in HDR or 4K at 60fps, a one-minute .MOV clip can easily exceed 200MB and stutter on older laptops. Converting MOV to standard H.264 MP4 inside QuickConvert while optionally scaling to 1080p produces a lightweight, universally playable video that opens smoothly in Windows Media Player, VLC, Chrome, Safari, Android Gallery, and every social video editor without installing extra codec packs.",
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
    blogGuideUrl: "/blog/how-to-compress-video-files-for-free-without-losing-quality",
    blogGuideTitle: "How to Convert & Compress iPhone MOV Videos to MP4 Locally",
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
    uniqueIntro:
      "Turn modern WebP web images into classic JPG files that open everywhere. Ideal for older photo editors, desktop apps, print shops, and upload forms.",
    defaultOutputFormat: "jpg",
    howToHeading: "How to Convert WebP to JPG Online",
    howToSteps: [
      {
        title: "Upload Your WebP Files",
        detail:
          "Drag and drop one or a whole batch of .webp images into the converter dropzone above.",
      },
      {
        title: "Confirm JPG Output & Quality",
        detail:
          "JPG is pre-selected automatically. Expand Advanced Options if you want to set JPG quality or resize image dimensions.",
      },
      {
        title: "Download Standard JPGs",
        detail:
          "Click Convert to transform every WebP into a clean, universally compatible JPG right in your browser.",
      },
    ],
    content: [
      "Almost every modern website—including Google Images, news outlets, e-commerce stores, and social platforms—now serves photos in the WebP format to speed up web browsing. That is great for website load times, but the moment you right-click and save an image to your computer, that .webp file becomes surprisingly frustrating to work with. Older versions of Adobe Photoshop, Microsoft Word, PowerPoint, desktop video editors, email clients, and marketplace listing forms routinely refuse to open or upload .webp files, demanding a standard JPG or PNG instead.",
      "Taking a blurry screenshot of the image just to get a JPG ruins resolution and crops pixels inaccurately, while uploading saved graphics or client assets to cloud WebP converter websites wastes time with ads, slow transfers, and unnecessary privacy exposure. Even simple batch conversions often hit artificial 5-file limits on ad-heavy online tools.",
      "QuickConvert solves WebP compatibility in under a second using your browser's native HTML5 Canvas engine—100% locally with zero server uploads. When you open this page, JPG is automatically pre-selected as the target format. Drop a single WebP thumbnail or 30 saved reference images at once, click Convert All, and your browser decodes and saves crisp, high-resolution JPGs directly on your computer or phone. Not a single image leaves your device, no sign-up is required, and zero watermarks are ever added.",
      "Want to control exact file weight or dimensions while converting? Click Advanced Options on any queued file to adjust JPG quality all the way up to 100% for maximum detail—or dial it down to 78% with a custom pixel width to keep presentations and email attachments lightweight. Working with a WebP sticker, logo, or icon that has a transparent background? Simply flip the output dropdown from JPG to PNG in one click to preserve crisp transparency without leaving the page.",
      "Fast, unlimited, watermark-free, and completely private—QuickConvert turns stubborn .webp downloads into clean, universal JPG photos ready for every desktop app, presentation deck, and upload form.",
      "This is especially useful for digital marketers, teachers, students, and e-commerce sellers who frequently save product photos, reference charts, or YouTube thumbnails from the browser only to discover that PowerPoint, Canva offline workflows, older Photoshop builds, or government portals strictly require .jpg files. Keeping quality around 90–95% ensures converted JPGs preserve sharp text and vibrant color fidelity while opening effortlessly on Windows, Mac, iOS, and Android. Because conversion happens locally inside your own browser, even confidential product photography and internal presentation graphics stay completely off remote servers.",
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
    blogGuideUrl: "/blog/png-vs-jpg-vs-webp-vs-avif-image-formats-explained",
    blogGuideTitle: "PNG vs. JPG vs. WebP vs. AVIF: WebP Compatibility Guide",
    relatedSlugs: ["heic-to-jpg", "compress-image", "png-to-webp"],
  },

  "video-to-gif": {
    slug: "video-to-gif",
    title: "Video to GIF Converter Online (Free, No Upload)",
    metaDescription:
      "Turn MP4, MOV or WebM videos into animated GIFs online for free. Set start time, size and speed. Runs in your browser, no upload, no watermark.",
    h1: "Convert Video to GIF Online - Free",
    subtitle:
      "Turn MP4, MOV, or WebM moments into smooth, shareable animated GIFs directly in your browser—zero watermarks and zero uploads.",
    badgeLabel: "GIF Maker • Pre-selected to GIF",
    uniqueIntro:
      "Turn short video highlights into smooth, looping animated GIFs with no watermarks. Trim the exact moment you need and customize resolution and frame rate.",
    defaultOutputFormat: "gif",
    howToHeading: "How to Convert a Video to GIF",
    howToSteps: [
      {
        title: "Drop Your Video Clip",
        detail:
          "Drag and drop any MP4, MOV, WebM, MKV, or AVI file into the converter above. Your clip stays locally in your browser.",
      },
      {
        title: "Trim Start/End & Pick Resolution",
        detail:
          "GIF is pre-selected automatically. Open Advanced Options to set Start and End times (3–6 seconds works best) and choose your target width.",
      },
      {
        title: "Convert & Download GIF",
        detail:
          "Click Convert to generate a smooth, watermark-free animated GIF locally via FFmpeg WebAssembly and download it immediately.",
      },
    ],
    tipsHeading: "Tips for Smaller GIF Files",
    tipsBullets: [
      "Keep clips short (3 to 6 seconds): Trimming dead intro and outro seconds cuts GIF file size faster than any other setting.",
      "Scale down to 480p width: Full 1080p GIFs quickly balloon past 20 MB, while 480px wide looks crisp in Discord, Slack, emails, and blog posts.",
      "Trim to one clear loop: Focus on a single action or reaction so the repeating loop feels smooth and stays lightweight.",
      "Use compressed MP4 for clips over 10 seconds: If your clip needs audio or runs longer than 10 seconds, a compressed MP4 will be much smaller than a GIF.",
    ],
    content: [
      "Animated GIFs remain the most effortless way to share short visual moments across Discord servers, Slack channels, GitHub pull requests, email newsletters, product documentation, and social media threads. Unlike MP4 videos—which require recipients to click play, load a media player, or deal with unexpected audio—an animated GIF plays immediately inline and loops seamlessly on every phone, desktop browser, and chat app in the world.",
      "Creating a high-quality GIF from an MP4 or screen recording online, however, is usually a frustrating experience. Most free video-to-GIF websites force you to upload your entire video file to remote servers, wait in slow processing queues, accept ugly muddy color banding, and download a GIF stamped with a giant brand logo in the corner unless you upgrade to a paid plan. If you are turning an internal software bug demo, private work tutorial, or family clip into a looping GIF, uploading raw footage to third-party servers is also an unnecessary privacy risk.",
      "QuickConvert delivers clean, watermark-free video to GIF conversion 100% privately inside your own web browser. Powered by on-demand FFmpeg WebAssembly, our converter automatically pre-selects GIF when you drop an MP4, MOV, WebM, MKV, or AVI file into the workspace above. Your browser decodes the clip and encodes the animated GIF right inside local memory—so zero bytes of your video ever touch an external server, and conversion begins the instant you click Convert.",
      "To get the crispest, smallest looping GIF that slides effortlessly beneath Discord's 10MB limit and loads fast inside blog posts or Notion docs, use the built-in Advanced Options panel before converting. Enter exact Start Time and End Time timestamps to isolate the tightest 3-to-6-second highlight from a longer video, and pick a web-friendly resolution (such as 480p or 720p) so motion stays smooth without bloated file sizes.",
      "Whether you are building reaction GIFs from YouTube edits, showcasing UI interactions inside a GitHub README, or creating punchy silent teasers for email marketing, QuickConvert lets you convert video to GIF online completely free—no watermarks, no account registration, no file limits, and 100% local browser privacy.",
      "Keep one golden rule in mind when crafting shareable GIFs: shorter loops almost always look sharper and load dramatically faster than 20-second clips. Trimming your video down to the punchiest 3 to 6 seconds at 480p or 720p produces a clean, fluid animated GIF that stays well below Discord's 10MB cap, embeds cleanly inside Notion or Slack, and loops smoothly across both mobile and desktop screens.",
    ],
    faqs: [
      {
        question: "What is the maximum video length for a GIF?",
        answer:
          "There is no strict artificial duration cap because conversion runs locally in your browser, though keeping GIFs between 3 and 10 seconds produces the best balance of smooth motion and manageable file size. For longer videos, use Trim Start and Trim End in Advanced Options to capture just the highlight.",
      },
      {
        question: "How do I reduce the file size of my GIF?",
        answer:
          "Open Advanced Options before converting, trim the clip down to 3–6 seconds, and select a smaller resolution such as 480p. Reducing duration and pixel width dramatically cuts GIF weight so it fits cleanly under Discord's 10 MB upload limit.",
      },
      {
        question: "Do converted GIFs loop automatically?",
        answer:
          "Yes. Every exported animated GIF is encoded to loop continuously and play automatically inline across browsers, Discord, Slack, email clients, and social feeds.",
      },
      {
        question: "Does it support MOV and WebM videos in addition to MP4?",
        answer:
          "Yes. You can convert MP4, Apple QuickTime MOV, WebM, MKV, and AVI clips directly to GIF in your browser without installing any codecs or uploading your files.",
      },
      {
        question: "How can I convert a video to GIF without losing quality?",
        answer:
          "Start with a clean source clip, trim only the exact moment you need, and pick 480p or 720p scaling with FFmpeg's Lanczos filter so text, cursors, and colors stay sharp while avoiding bloated file sizes.",
      },
    ],
    blogGuideUrl: "/blog/how-to-convert-video-to-gif-online-for-free",
    blogGuideTitle: "How to Convert Video to GIF Online for Free (FPS & Quality Guide)",
    relatedSlugs: ["compress-video", "mov-to-mp4", "mp4-to-mp3"],
  },
};

export const CONVERT_PAGE_SLUGS = Object.keys(CONVERT_PAGES_DATA);

export function getConvertPageBySlug(slug: string): ConvertPageData | undefined {
  return CONVERT_PAGES_DATA[slug];
}
