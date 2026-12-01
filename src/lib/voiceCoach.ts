import type { CoachLanguage } from '@/types';

export type CuePriority =
  | 'safety'
  | 'form'
  | 'setup'
  | 'movement'
  | 'progress'
  | 'encouragement';

const PRIORITY_RANK: Record<CuePriority, number> = {
  safety: 1,
  form: 2,
  setup: 3,
  movement: 4,
  progress: 5,
  encouragement: 6,
};

interface QueuedUtterance {
  text: string;
  priority: CuePriority;
}

class VoiceCoachManager {
  private enabled = true;
  private language: CoachLanguage = 'English';
  private queue: QueuedUtterance[] = [];
  private speaking = false;
  private lastSpokenAt = 0;
  private lastText = '';
  private lastTextAt = 0;
  private watchdogId: ReturnType<typeof setTimeout> | null = null;

  isSupported(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.stop();
    }
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  setLanguage(language: CoachLanguage): void {
    this.language = language;
  }

  private getLangTag(): string {
    switch (this.language) {
      case 'Hindi':
        return 'hi-IN';
      case 'Kannada':
        return 'kn-IN';
      case 'Punjabi':
        return 'pa-IN';
      case 'Tamil':
        return 'ta-IN';
      case 'Telugu':
        return 'te-IN';
      case 'Malayalam':
        return 'ml-IN';
      case 'Marathi':
        return 'mr-IN';
      case 'Bengali':
        return 'bn-IN';
      case 'Hinglish':
        return 'en-IN';
      default:
        return 'en-US';
    }
  }

  private pickVoice(langTag: string): SpeechSynthesisVoice | null {
    if (!this.isSupported()) return null;
    const voices = window.speechSynthesis.getVoices();
    if (!voices || voices.length === 0) return null;

    const exact = voices.find((v) => v.lang.toLowerCase() === langTag.toLowerCase());
    if (exact) return exact;

    const prefix = langTag.split('-')[0].toLowerCase();
    const partial = voices.find((v) => v.lang.toLowerCase().startsWith(prefix));
    if (partial) return partial;

    const english = voices.find((v) => v.lang.toLowerCase().startsWith('en'));
    return english ?? voices[0] ?? null;
  }

  speak(text: string, priority: CuePriority = 'movement', cooldownMs = 3500): void {
    if (!this.enabled || !this.isSupported()) return;
    const clean = text.trim();
    if (!clean) return;

    const now = Date.now();

    // Prevent repeating the exact same phrase too soon
    if (clean === this.lastText && now - this.lastTextAt < Math.max(cooldownMs, 6000)) {
      return;
    }

    // Global anti-chatter cooldown for lower-priority cues
    if (priority !== 'safety' && priority !== 'progress' && now - this.lastSpokenAt < cooldownMs) {
      return;
    }

    if (priority === 'safety') {
      // Safety cues preempt everything
      this.queue = [];
      window.speechSynthesis.cancel();
      this.speaking = false;
    } else if (this.queue.length >= 2) {
      // Keep queue bounded so speech never falls behind live workout
      this.queue.sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]);
      this.queue = this.queue.slice(0, 1);
    }

    this.queue.push({ text: clean, priority });
    this.queue.sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]);

    if (!this.speaking) {
      this.pump();
    }
  }

  private clearWatchdog(): void {
    if (this.watchdogId !== null) {
      clearTimeout(this.watchdogId);
      this.watchdogId = null;
    }
  }

  private pump(): void {
    this.clearWatchdog();

    if (!this.enabled || !this.isSupported()) {
      this.queue = [];
      this.speaking = false;
      return;
    }

    const next = this.queue.shift();
    if (!next) {
      this.speaking = false;
      return;
    }

    this.speaking = true;
    const now = Date.now();
    this.lastSpokenAt = now;
    this.lastText = next.text;
    this.lastTextAt = now;

    try {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }

      const utterance = new SpeechSynthesisUtterance(next.text);
      const langTag = this.getLangTag();
      utterance.lang = langTag;
      const voice = this.pickVoice(langTag);
      if (voice) utterance.voice = voice;
      utterance.rate = 0.98;
      utterance.pitch = 1.0;

      const finish = () => {
        this.clearWatchdog();
        this.speaking = false;
        this.pump();
      };

      utterance.onend = finish;
      utterance.onerror = finish;

      // Guard against browsers that occasionally drop speechSynthesis onend events
      const maxMs = Math.max(5000, next.text.length * 110);
      this.watchdogId = setTimeout(finish, maxMs);

      window.speechSynthesis.speak(utterance);
    } catch {
      this.clearWatchdog();
      this.speaking = false;
    }
  }

  pause(): void {
    if (!this.isSupported()) return;
    try {
      window.speechSynthesis.pause();
    } catch {
      // Ignore on browsers without pause support
    }
  }

  resume(): void {
    if (!this.isSupported()) return;
    try {
      window.speechSynthesis.resume();
    } catch {
      // Ignore on browsers without resume support
    }
  }

  stop(): void {
    this.clearWatchdog();
    this.queue = [];
    this.speaking = false;
    if (this.isSupported()) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
  }
}

export const voiceCoach = new VoiceCoachManager();
