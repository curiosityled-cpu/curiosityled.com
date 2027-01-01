import { useEffect, useState } from "react";
import {
  loadMaterial,
  materialTick,
  subscribeMaterials,
} from "@/lib/living-journey/atlas/materials";

/**
 * Keeps a view in step with its world's albedo.
 *
 * Returns a counter that changes when a tile finishes decoding, so a caller can
 * key its memo on it: the world draws procedurally straight away and re-draws
 * with its material a moment later. Nothing waits on a texture, and a tile that
 * never arrives simply leaves the procedural render in place.
 */
export default function useAtlasMaterials(biomeIds = []) {
  const [tick, setTick] = useState(materialTick);
  const key = biomeIds.filter(Boolean).join("|");

  useEffect(() => {
    if (!key) return undefined;
    key.split("|").forEach((id) => loadMaterial(id));
    return subscribeMaterials(setTick);
  }, [key]);

  return tick;
}