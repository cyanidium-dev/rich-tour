import {
  PortableText,
  type PortableTextComponents,
  type PortableTextMarkComponentProps,
  type PortableTextTypeComponentProps,
} from "@portabletext/react";
import type { ReactNode } from "react";

import type { PortableTextBlock } from "@/shared/lib";
import { cn } from "@/shared/lib";

import styles from "./BlockContent.module.css";
import RichTextImage from "./RichTextImage";

/** Program and excursion text spans the container: full width up to the 1120px text column. */
const textImageSizes = "(max-width: 1279px) 100vw, 1120px";

function renderHeader(children: ReactNode, largeBullet = false) {
  return (
    <div className="mb-4 flex gap-x-5">
      <div
        className={cn(
          largeBullet ? "size-6" : "size-[18px]",
          "mt-[4px] shrink-0 rounded-full bg-main",
        )}
        style={{
          opacity: 1,
          transform: "translate3d(0px, 0px, 0px) scale3d(1, 1, 1)",
          willChange: "opacity, transform",
        }}
      />
      <p
        className={cn(
          largeBullet
            ? "min-w-0 flex-1 text-[20px] leading-[1.23] font-semibold"
            : "min-w-0 flex-1 text-20med font-normal",
        )}
      >
        {children}
      </p>
    </div>
  );
}

const blockComponents: NonNullable<PortableTextComponents["block"]> = {
  normal: ({ children }) => (
    <p className="mb-3 ml-10 text-14reg xl:mb-3 xl:text-16reg">{children}</p>
  ),

  h1: ({ children }) => renderHeader(children),
  h2: ({ children }) => renderHeader(children),
  h3: ({ children }) => renderHeader(children),
  h4: ({ children }) => renderHeader(children),

  blockquote: ({ children }) => (
    <blockquote className="my-4 border-l-4 border-quote-line pl-4 text-quote-text italic">
      {children}
    </blockquote>
  ),
};

const components: Partial<PortableTextComponents> = {
  marks: {
    link: ({
      children,
      value,
    }: PortableTextMarkComponentProps<{ _type: "link"; href: string }>) => {
      // A span can carry the "link" mark without its definition; its text then stays plain.
      if (!value) return <>{children}</>;
      const rel = !value.href.startsWith("/") ? "noopener noreferrer" : undefined;
      return (
        <a
          href={value.href}
          rel={rel}
          target={rel ? "_blank" : undefined}
          className="text-hyperlink underline hover:text-hyperlink-hover"
        >
          {children}
        </a>
      );
    },
  },

  block: blockComponents,

  types: {
    image: ({ value }: PortableTextTypeComponentProps<unknown>) => (
      <RichTextImage value={value} sizes={textImageSizes} />
    ),
  },

  list: {
    bullet: ({ children }) => <ul className="ml-6 list-disc space-y-2">{children}</ul>,
  },
};

const programComponents: Partial<PortableTextComponents> = {
  ...components,
  block: {
    ...blockComponents,
    normal: ({ children }) => <p className={styles.programParagraph}>{children}</p>,
    h1: ({ children }) => renderHeader(children, true),
    h2: ({ children }) => renderHeader(children, true),
    h3: ({ children }) => renderHeader(children, true),
    h4: ({ children }) => renderHeader(children, true),
  },
  list: {
    bullet: ({ children }) => <ul className={styles.programList}>{children}</ul>,
  },
};

export default function BlockContent({
  value,
  programListStyle = false,
}: {
  value: PortableTextBlock[] | undefined;
  programListStyle?: boolean;
}) {
  return (
    <PortableText
      value={value ?? []}
      components={programListStyle ? programComponents : components}
    />
  );
}
