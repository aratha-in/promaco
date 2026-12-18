import "./globals.css";

export const metadata = {
  title: "PROMACON Buildtech | Premium Construction & Interior Design",
  description: "PROMACON Buildtech is a professionally managed construction and interior contracting company. We specialize in the construction, renovation, and premium interior design fit-out of apartments, villas, offices, and retail showrooms.",
  keywords: "Interior design, construction company, building contractors, office fit-out, premium retail interiors, renovation, Purple Interiors, PROMACON Interiors",
  openGraph: {
    title: "PROMACON Buildtech | Premium Construction & Interior Design",
    description: "Designing Spaces That Reflect You, with Timeless Elegance. Turnkey construction, luxury interior design, and solar solutions.",
    type: "website",
    images: [
      {
        url: "/promacon-buildtech-llp-logo.png",
        width: 1792,
        height: 399,
        alt: "PROMACON Buildtech Logo",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "PROMACON Buildtech | Premium Construction & Interior Design",
    description: "Designing Spaces That Reflect You, with Timeless Elegance.",
    images: ["/promacon-buildtech-llp-logo.png"],
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        {children}
      </body>
    </html>
  );
}
