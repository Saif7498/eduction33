import React, { useState, useEffect } from "react";
import { Shield, CheckCircle2 } from "lucide-react";
import { getSetting } from "../lib/db";

export default function Terms() {
  const [themeColor, setThemeColor] = useState("#ef4444");
  const [termsContent, setTermsContent] = useState("");

  useEffect(() => {
    const loadSettings = async () => {
      const userColor = await getSetting("userThemeColor");
      const adminColor = await getSetting("themeColor");
      const color = userColor || adminColor;
      if (color) setThemeColor(color);

      const content = await getSetting("termsContent");
      if (content) {
        setTermsContent(content);
      } else {
        setTermsContent("We want to make it absolutely clear that all options and features within this application are completely free of charge. You will not be asked to pay for recording, translating, using AI chat, generating AI images, or any other functionality provided here. This app is built for the benefit of the community.");
      }
    };
    loadSettings();
  }, []);

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-8">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto border border-zinc-200">
            <Shield className="w-8 h-8 text-zinc-500" />
          </div>
          <h1 className="text-3xl font-bold">Terms and Conditions</h1>
          <p className="text-zinc-500">
            Please read these terms carefully before using the application.
          </p>
        </div>

        <div className="bg-white border border-zinc-200 rounded-3xl p-8 space-y-8">
          {termsContent && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold flex items-center space-x-2">
                <CheckCircle2 className="w-6 h-6" style={{ color: themeColor }} />
                <span>100% Free to Use</span>
              </h2>
              <p className="text-zinc-600 leading-relaxed whitespace-pre-wrap">
                {termsContent}
              </p>
            </div>
          )}

          <div className="space-y-4">
            <h2 className="text-xl font-bold flex items-center space-x-2">
              <CheckCircle2 className="w-6 h-6" style={{ color: themeColor }} />
              <span>AI Safety and Ethics</span>
            </h2>
            <p className="text-zinc-600 leading-relaxed">
              Our AI features (Chat and Image Generation) are designed with strict safety guidelines. 
              Users are prohibited from generating inappropriate, sexual, or harmful content. 
              Specifically, generating images of females or inappropriate human figures is restricted to maintain the educational and ethical integrity of the platform.
            </p>
          </div>

          <div className="space-y-4">
            <h2 className="text-xl font-bold flex items-center space-x-2">
              <CheckCircle2 className="w-6 h-6" style={{ color: themeColor }} />
              <span>Offline Functionality</span>
            </h2>
            <p className="text-zinc-600 leading-relaxed">
              Core features like voice recording and note-taking work without an internet connection. 
              However, AI-powered features (Translation, AI Chat, AI Image Generation) require an active internet connection to function.
            </p>
          </div>

          <div className="space-y-4">
            <h2 className="text-xl font-bold flex items-center space-x-2">
              <CheckCircle2 className="w-6 h-6" style={{ color: themeColor }} />
              <span>Data Privacy and Sync</span>
            </h2>
            <p className="text-zinc-600 leading-relaxed">
              Your data is stored locally on your device for fast access and offline use. If you are logged in, your data is securely synced to our cloud servers (Firebase) for backup and multi-device access. We do not use your data for any other purpose.
            </p>
          </div>

          <div className="space-y-4">
            <h2 className="text-xl font-bold flex items-center space-x-2">
              <CheckCircle2 className="w-6 h-6" style={{ color: themeColor }} />
              <span>User Responsibility</span>
            </h2>
            <p className="text-zinc-600 leading-relaxed">
              Users are responsible for the content they record and generate. The application is intended for educational and religious purposes. Any misuse of the platform for illegal or unethical activities is strictly prohibited.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
