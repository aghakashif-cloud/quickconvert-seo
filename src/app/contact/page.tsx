"use client";

import React, { useState } from "react";
import {
  Mail,
  MessageSquare,
  Send,
  CheckCircle2,
  AlertCircle,
  Loader2,
  MapPin,
  Clock,
  Bug,
  HelpCircle,
} from "lucide-react";

const WEB3FORMS_ACCESS_KEY = "35b7f2ce-025c-4af2-968d-632e16697751";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim() || isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    setSubmitted(false);
    setErrorMessage("");

    try {
      const response = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          access_key: WEB3FORMS_ACCESS_KEY,
          from_name: "QuickConvert & SEO Tools Contact Form",
          name: name.trim(),
          email: email.trim(),
          subject:
            subject.trim() || "New Contact Form Message — QuickConvert & SEO Tools",
          message: message.trim(),
          botcheck: "",
        }),
      });

      const data = await response.json();

      if (response.ok && data?.success) {
        setSubmitted(true);
        setName("");
        setEmail("");
        setSubject("");
        setMessage("");
      } else {
        setErrorMessage(
          data?.message ||
            "Failed to send your message. Please try again or email us directly."
        );
      }
    } catch {
      setErrorMessage(
        "Network error while sending your message. Please check your connection and try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 flex flex-col">
      <div className="max-w-4xl mx-auto w-full py-12 px-6 space-y-10">

        {/* Header */}
        <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-8 space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-semibold">
            <MessageSquare className="w-3.5 h-3.5" />
            Get in Touch
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight">
            Contact Us
          </h1>
          <p className="text-sm md:text-base text-slate-400 leading-relaxed">
            Have a question about our client-side File Converter, feedback on the AI YouTube Metadata Studio, or a business inquiry? Fill out the form below or reach out to us directly via email.
          </p>
        </div>

        {/* Contact Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Contact Information Sidebar */}
          <div className="space-y-4">
            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                <Mail className="w-5 h-5" />
              </div>
              <h2 className="text-base font-bold text-white">Email Support</h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                For general inquiries, technical support, or advertising questions:
              </p>
              <a
                href="mailto:support@quickconvertseo.com"
                className="inline-block text-sm font-semibold text-indigo-400 hover:text-indigo-300 break-all"
              >
                support@quickconvertseo.com
              </a>
            </div>

            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                <Clock className="w-5 h-5" />
              </div>
              <h2 className="text-base font-bold text-white">Response Time</h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                We review all user messages daily and typically respond within 24–48 business hours.
              </p>
            </div>

            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
                <MapPin className="w-5 h-5" />
              </div>
              <h2 className="text-base font-bold text-white">Location</h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                Karachi, Pakistan
                <br />
                Built by Muhammad Kashif • QuickConvert &amp; SEO Tools
              </p>
            </div>
          </div>

          {/* Contact Form UI */}
          <div className="lg:col-span-2 bg-slate-900/70 border border-slate-800 rounded-2xl p-6 md:p-8">
            <h2 className="text-xl font-bold text-white mb-2">Send Us a Message</h2>
            <p className="text-xs text-slate-400 mb-6">
              Please fill in the fields below and our team will get back to you promptly.
            </p>

            {submitted && (
              <div className="mb-6 bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-4 flex items-start gap-3 text-emerald-300 text-xs md:text-sm">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">
                    Message sent successfully! We will reply soon.
                  </p>
                  <p className="text-emerald-300/80 mt-0.5">
                    Thank you for contacting QuickConvert &amp; SEO Tools. We have
                    received your message in our inbox.
                  </p>
                </div>
              </div>
            )}

            {errorMessage && (
              <div className="mb-6 bg-rose-500/10 border border-rose-500/30 rounded-xl p-4 flex items-start gap-3 text-rose-300 text-xs md:text-sm">
                <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Could not send message</p>
                  <p className="text-rose-300/85 mt-0.5">{errorMessage}</p>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="contact-name"
                    className="block text-xs font-medium text-slate-300 mb-1.5"
                  >
                    Your Name *
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Jane Doe"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-email"
                    className="block text-xs font-medium text-slate-300 mb-1.5"
                  >
                    Email Address *
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="jane@example.com"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="contact-subject"
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  Subject
                </label>
                <input
                  id="contact-subject"
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Feature Request / Bug Report / General Question"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label
                  htmlFor="contact-message"
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  Message *
                </label>
                <textarea
                  id="contact-message"
                  rows={5}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="How can we help you today?"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-4 text-sm text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-y"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-semibold shadow-lg shadow-indigo-600/25 transition inline-flex items-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    Send Message
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* What to Include in a Bug Report */}
        <section
          aria-labelledby="bug-report-guide-heading"
          className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 md:p-8 space-y-5"
        >
          <div className="flex items-center gap-2.5 border-b border-slate-800/80 pb-4">
            <Bug className="w-5 h-5 text-indigo-400 shrink-0" />
            <h2
              id="bug-report-guide-heading"
              className="text-xl font-bold text-white"
            >
              What to Include When Reporting a Bug
            </h2>
          </div>

          <p className="text-xs md:text-sm text-slate-300 leading-relaxed">
            Because our file converters and PDF tools run locally inside your
            browser without uploading your files to our servers, we cannot see
            the file that triggered an error. Sharing a few specific details in
            your message helps us reproduce and fix the issue much faster. We
            review incoming messages daily and typically reply within{" "}
            <strong className="text-white">24–48 business hours</strong> (1–2
            business days).
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-slate-950/75 border border-slate-800 rounded-xl p-4 space-y-1.5">
              <h3 className="text-sm font-bold text-white">
                1. Browser &amp; Device
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Tell us which browser and device you were using—for example,
                Chrome on Windows, Edge on laptop, Safari on iPhone, or Chrome
                on Android.
              </p>
            </div>

            <div className="bg-slate-950/75 border border-slate-800 rounded-xl p-4 space-y-1.5">
              <h3 className="text-sm font-bold text-white">
                2. File Type &amp; File Size
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Include the input format, target format, and approximate file
                size (for example: &ldquo;1.8 GB MP4 to MP3&rdquo; or &ldquo;12
                MB scanned PDF to DOCX&rdquo;).
              </p>
            </div>

            <div className="bg-slate-950/75 border border-slate-800 rounded-xl p-4 space-y-1.5">
              <h3 className="text-sm font-bold text-white">
                3. Error Text or Screenshot
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Copy the exact error text shown on screen—if the converter error
                box has a <strong className="text-slate-200">Show details</strong>{" "}
                button, include those details or email a screenshot to{" "}
                <span className="text-indigo-300">
                  support@quickconvertseo.com
                </span>
                .
              </p>
            </div>
          </div>
        </section>

        {/* 4 Common Questions Before Contacting Support */}
        <section
          aria-labelledby="contact-faq-heading"
          className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 md:p-8 space-y-5"
        >
          <div className="flex items-center gap-2.5 border-b border-slate-800/80 pb-4">
            <HelpCircle className="w-5 h-5 text-indigo-400 shrink-0" />
            <h2
              id="contact-faq-heading"
              className="text-xl font-bold text-white"
            >
              Common Questions Before You Write
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-slate-950/75 border border-slate-800 rounded-xl p-5 space-y-2">
              <h3 className="text-sm font-bold text-white">
                1. My file did not convert—what should I try first?
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                First check that the file opens normally on your device and is
                not password-protected or DRM-locked. If an error banner appears
                in the converter, click{" "}
                <strong className="text-white">Show details</strong> to see the
                exact reason, refresh the tab once, and retry. If it still
                fails, send us the file format, approximate size, and error
                message.
              </p>
            </div>

            <div className="bg-slate-950/75 border border-slate-800 rounded-xl p-5 space-y-2">
              <h3 className="text-sm font-bold text-white">
                2. Why did a large file crash or stop in my browser?
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Web browsers cap how much memory a single WebAssembly tab can
                use. For large videos (especially over 1 GB), close extra tabs
                and use <strong className="text-white">M4A (Audio Extract - Fast Copy)</strong>{" "}
                when you only need the audio track, or trim long videos into
                shorter segments. For full multi-gigabyte video re-encoding, a
                desktop app is more dependable than a browser tab.
              </p>
            </div>

            <div className="bg-slate-950/75 border border-slate-800 rounded-xl p-5 space-y-2">
              <h3 className="text-sm font-bold text-white">
                3. Why am I seeing an issue on my mobile phone?
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Phones give browser tabs much less RAM than desktop computers,
                and in-app browsers inside WhatsApp, Facebook, or Instagram
                often restrict file downloads and WebAssembly workers. Open the
                page directly in Safari or Chrome instead of an in-app browser,
                and use a desktop browser for large videos or local AI models.
              </p>
            </div>

            <div className="bg-slate-950/75 border border-slate-800 rounded-xl p-5 space-y-2">
              <h3 className="text-sm font-bold text-white">
                4. Can I suggest a new tool or format?
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Yes—new tools on QuickConvert &amp; SEO Tools come directly from
                creator and everyday user requests. Send a short note through
                the form above describing the format or task you want simplified
                (for example, a specific PDF, image, audio, or YouTube
                workflow), and we will review it for future updates.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
