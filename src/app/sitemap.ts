import type { MetadataRoute } from "next";
import { publishedPosts } from "@/data/posts";
import { projects } from "@/data/projects";
import { siteUrl } from "@/lib/utils";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return [
    { url: siteUrl, lastModified, changeFrequency: "monthly", priority: 1 },
    { url: `${siteUrl}/portfolio`, lastModified, changeFrequency: "monthly", priority: 0.9 },
    { url: `${siteUrl}/projects`, lastModified, changeFrequency: "monthly", priority: 0.8 },
    ...projects.map((project) => ({
      url: `${siteUrl}/projects/${project.slug}`,
      lastModified,
      changeFrequency: "yearly" as const,
      priority: 0.7,
    })),
    ...(publishedPosts.length > 0
      ? [
          {
            url: `${siteUrl}/blog`,
            lastModified,
            changeFrequency: "weekly" as const,
            priority: 0.7,
          },
          ...publishedPosts.map((post) => ({
            url: `${siteUrl}/blog/${post.slug}`,
            lastModified: new Date(post.date),
            changeFrequency: "yearly" as const,
            priority: 0.6,
          })),
        ]
      : []),
    { url: `${siteUrl}/resume`, lastModified, changeFrequency: "yearly", priority: 0.5 },
  ];
}
