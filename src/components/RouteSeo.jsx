import { Helmet } from "react-helmet";
import { useContext } from "react";
import { useLocation } from "react-router-dom";
import CartItemContext from "../context/CartItemContext";

import { SITE_URL, DEFAULT_OG_IMAGE, getPageMetadata } from "../lib/seo";

export default function RouteSeo() {
  const { pathname } = useLocation();
  const { COURSES = [] } = useContext(CartItemContext);
  const normalizedPath = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  const metadata = getPageMetadata(normalizedPath, COURSES);
  const canonicalUrl = metadata && metadata.indexable !== false
    ? `${SITE_URL}${normalizedPath}`
    : null;
  const title = metadata?.title || "T.O Analytics";
  const description =
    metadata?.description ||
    "T.O Analytics provides practical technology training, mentorship and software solutions.";
  const structuredData = metadata && metadata.indexable !== false && canonicalUrl
    ? JSON.stringify({
        "@context": "https://schema.org",
        "@type": "WebPage",
        "@id": `${canonicalUrl}#webpage`,
        url: canonicalUrl,
        name: title,
        description,
        inLanguage: "en",
        isPartOf: { "@id": `${SITE_URL}/#website` },
      }).replace(/</g, "\\u003c")
    : null;

  return (
    <Helmet>
      <title>{title}</title>
      <meta name="description" content={description} />
      <meta
        name="robots"
        content={
          metadata?.indexable === false || !metadata
            ? "noindex, nofollow"
            : "index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1"
        }
      />
      {canonicalUrl && <link rel="canonical" href={canonicalUrl} />}
      <meta property="og:type" content="website" />
      <meta property="og:site_name" content="T.O Analytics" />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      {canonicalUrl && <meta property="og:url" content={canonicalUrl} />}
      <meta property="og:image" content={DEFAULT_OG_IMAGE} />
      <meta property="og:image:type" content="image/png" />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:image:alt" content="T.O Analytics offers practical technology training, mentorship and software solutions." />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={DEFAULT_OG_IMAGE} />
      <meta name="twitter:image:alt" content="T.O Analytics offers practical technology training, mentorship and software solutions." />
      {structuredData && (
        <script type="application/ld+json">{structuredData}</script>
      )}
    </Helmet>
  );
}
