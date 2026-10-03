import { Mail } from "lucide-react";
import { GithubIcon, LinkedinIcon } from "@/components/ui/brand-icons";
import { personal } from "@/data/personal";
import { cn } from "@/lib/utils";

export const socials = [
  { label: "GitHub", href: personal.github, Icon: GithubIcon },
  { label: "LinkedIn", href: personal.linkedin, Icon: LinkedinIcon },
  { label: "Email", href: `mailto:${personal.email}`, Icon: Mail },
];

export function SocialLinks({ className }: { className?: string }) {
  return (
    <ul className={cn("flex items-center gap-2", className)}>
      {socials.map(({ label, href, Icon }) => (
        <li key={label}>
          <a
            href={href}
            aria-label={label}
            title={label}
            {...(href.startsWith("http") && { target: "_blank", rel: "noopener noreferrer" })}
            className="grid size-11 place-items-center rounded-control border border-line text-fg-muted transition-colors duration-150 hover:border-line-strong hover:bg-surface-2 hover:text-fg"
          >
            <Icon className="size-[18px]" />
          </a>
        </li>
      ))}
    </ul>
  );
}
