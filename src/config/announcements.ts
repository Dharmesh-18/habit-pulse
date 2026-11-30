// src/config/announcements.ts
import type { AppView } from "../components/layout/AppHeader";

export interface FeatureAnnouncement {
  /** Unique release key — changing this automatically re-shows the banner to all users */
  id: string;
  badge: string;
  title: string;
  description: string;
  /** Optional quick-navigation button inside the banner */
  action?: {
    label: string;
    targetView: AppView;
  };
  /** Set to false if you ever want to temporarily hide all banners */
  isActive: boolean;
}

export const LATEST_ANNOUNCEMENT: FeatureAnnouncement = {
  id: "2026-11-25-pets-chests-v1",
  badge: "NEW",
  title: "Pets and Chests!",
  description:
    "Unlock Chests on milestones. Adopt pets, maintain stream & watch them grow! ",
  action: {
    label: "Get Your Pet!",
    targetView: "shop",
  },
  isActive: true,
};