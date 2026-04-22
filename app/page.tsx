'use client'
import dynamic from "next/dynamic";

const GeoJSONEditor = dynamic(
  () => import("@/components/GeoJSONEditor"),
  { ssr: false }
);

export default function Home() {
  return <GeoJSONEditor />;
}
