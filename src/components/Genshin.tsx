"use client";

import { useState, useEffect, useRef } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import Image from "next/image";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "./ui/button";
import Link from "next/link";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle, UserPlus, X } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  cn,
  formatCharacterDisplayName,
  formatCharacterIconFilename,
  formatWeaponDisplayName,
  formatArtifactSetDisplayName,
  formatMaterialDisplayName,
} from "@/lib/utils";

interface Weapon {
  key: string;
  level: number;
  refinement: number;
  location?: string;
}

interface Artifact {
  setKey: string;
  slotKey: string;
  level: number;
  rarity: number;
  location?: string;
}

interface Character {
  key: string;
  level: number;
  constellation: number;
  weapon?: Weapon;
  artifacts?: Artifact[];
}

interface GenshinData {
  format?: string;
  version?: number;
  kamera_version?: string;
  source?: string;
  characters?: Character[];
  weapons?: Weapon[];
  artifacts?: Artifact[];
  materials?: Record<string, number>;
}

const SHOWCASE_SIZE = 5;
const SHOWCASE_STORAGE_KEY = "genshinShowcase";

interface GenshinProps {
  initialData: GenshinData | null;
  onInvalidData: () => void;
  userId?: string | null;
}

export default function Genshin({ initialData, onInvalidData, userId }: GenshinProps) {
  const [data, setData] = useState<GenshinData | null>(initialData);
  const [activeTab, setActiveTab] = useState("characters");
  const [error, setError] = useState<string | null>(null);
  const [showcaseKeys, setShowcaseKeys] = useState<(string | null)[]>(() =>
    Array(SHOWCASE_SIZE).fill(null)
  );
  const skipNextSaveRef = useRef(true);

  useEffect(() => {
    if (initialData) {
      validateData(initialData);
    }
  }, [initialData]);

  useEffect(() => {
    if (!userId || !data?.characters?.length) return;
    try {
      const stored = localStorage.getItem(`${SHOWCASE_STORAGE_KEY}_${userId}`);
      if (stored) {
        const parsed = JSON.parse(stored) as string[];
        if (Array.isArray(parsed) && parsed.length === SHOWCASE_SIZE) {
          const valid = parsed.map((k) => (k && data.characters?.some((c) => c.key === k) ? k : null));
          setShowcaseKeys(valid);
        }
      }
    } catch {
      // ignore invalid stored data
    }
  }, [userId, data?.characters]);

  useEffect(() => {
    if (!userId) return;
    if (skipNextSaveRef.current) {
      skipNextSaveRef.current = false;
      return;
    }
    localStorage.setItem(`${SHOWCASE_STORAGE_KEY}_${userId}`, JSON.stringify(showcaseKeys));
  }, [userId, showcaseKeys]);

  const validateData = (data: GenshinData | null) => {
    if (!data) {
      setError("No data provided. Please upload a JSON file.");
      onInvalidData();
      return;
    }

    // Check if at least one of the data properties exists
    if (
      !data.characters &&
      !data.weapons &&
      !data.artifacts &&
      !data.materials
    ) {
      setError("Invalid JSON structure. No valid data found in file.");
      onInvalidData();
      return;
    }

    setData(data);
    setError(null);
  };

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  if (!data) {
    return <p>Please upload a valid JSON file</p>;
  }

  const characterCount = data.characters?.length ?? 0;
  const weaponCount = data.weapons?.length ?? 0;
  const artifactCount = data.artifacts?.length ?? 0;

  // Create a map of characters to their equipped items
  const characterEquipment: { [key: string]: { weapon?: Weapon; artifacts?: Artifact[] } } = {};
  (data.characters ?? []).forEach(char => {
    characterEquipment[char.key] = { weapon: undefined, artifacts: [] };
  });

  (data.weapons ?? []).forEach(weapon => {
    if (weapon.location && characterEquipment[weapon.location]) {
      characterEquipment[weapon.location].weapon = weapon;
    }
  });

  (data.artifacts ?? []).forEach(artifact => {
    if (artifact.location && characterEquipment[artifact.location]) {
      if (!characterEquipment[artifact.location].artifacts) {
        characterEquipment[artifact.location].artifacts = [];
      }
      characterEquipment[artifact.location].artifacts!.push(artifact);
    }
  });

  const allCharacters = (data.characters ?? []).sort((a, b) =>
    a.key.localeCompare(b.key)
  );
  const showcaseSlots = showcaseKeys.map((key) => {
    if (!key) return null;
    const char = data.characters?.find((c) => c.key === key);
    if (!char) return null;
    return {
      ...char,
      weapon: characterEquipment[char.key]?.weapon,
      artifacts: characterEquipment[char.key]?.artifacts,
    };
  });

  const setShowcaseSlot = (index: number, characterKey: string | null) => {
    setShowcaseKeys((prev) => {
      const next = [...prev];
      next[index] = characterKey;
      return next;
    });
  };

  const getOptionsForSlot = (slotIndex: number) =>
    allCharacters.filter(
      (c) =>
        !showcaseKeys.some((k, i) => i !== slotIndex && k === c.key)
    );

  const topWeapons = (data.weapons ?? []).sort((a, b) => b.level - a.level).slice(0, 5);



  return (
    <div className="container mx-auto p-4">
      <h1 className="text-3xl font-bold mb-6">Genshin Impact </h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Card>
          <CardHeader>
            <CardTitle>Characters</CardTitle>
            <CardDescription>Total owned</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-4xl font-bold">{characterCount}</p>
            <div className="mt-4">
              <Button asChild>
                <Link href="/characters">View All Characters</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Weapons</CardTitle>
            <CardDescription>Total owned</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-4xl font-bold">{weaponCount}</p>
            <div className="mt-4">
              <Button asChild>
                <Link href="/weapons">View All Weapons</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Artifacts</CardTitle>
            <CardDescription>Total owned</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-4xl font-bold">{artifactCount}</p>
            <div className="mt-4">
              <Button asChild>
                <Link href="/artifacts">View All Artifacts</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="characters">Characters</TabsTrigger>
          <TabsTrigger value="weapons">Weapons</TabsTrigger>
          <TabsTrigger value="materials">Materials</TabsTrigger>
        </TabsList>
        <TabsContent value="characters">
          <Card>
            <CardHeader>
              <CardTitle>Character Showcase</CardTitle>
              <CardDescription>
                Build a team of up to 5 characters. Each slot has its own
                portrait, stats, and dropdown.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
                {Array.from({ length: SHOWCASE_SIZE }, (_, i) => {
                  const char = showcaseSlots[i];
                  const displayName = char
                    ? formatCharacterDisplayName(char.key)
                    : null;
                  return (
                    <div
                      key={i}
                      className={cn(
                        "relative flex flex-col rounded-xl border p-3 min-h-[280px]",
                        char
                          ? "border-indigo-200 bg-indigo-50/40"
                          : "border-dashed border-gray-300 bg-gray-50/70"
                      )}
                    >
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-xs font-semibold uppercase tracking-wide text-indigo-700">
                          Slot {i + 1}
                        </span>
                        {char && (
                          <button
                            type="button"
                            onClick={() => setShowcaseSlot(i, null)}
                            className="rounded-full p-1 text-gray-500 hover:bg-white hover:text-red-600"
                            aria-label={`Clear slot ${i + 1}`}
                            title="Clear slot"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        )}
                      </div>

                      {char ? (
                        <Link
                          href={`/characters/${encodeURIComponent(char.key)}`}
                          className="flex flex-col items-center text-center mb-3 group"
                          title={`View ${displayName} details`}
                        >
                          <div className="relative w-20 h-20 rounded-lg overflow-hidden ring-1 ring-indigo-200 bg-white mb-2 group-hover:ring-indigo-500">
                            <Image
                              src={`/character-portraits/${formatCharacterIconFilename(
                                char.key
                              )}`}
                              alt={displayName ?? char.key}
                              fill
                              className="object-cover"
                              onError={(e) => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src = "/placeholder.svg";
                              }}
                            />
                          </div>
                          <p className="font-semibold text-sm text-gray-900 leading-tight">
                            {displayName}
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            Lv. {char.level} · C{char.constellation}
                          </p>
                        </Link>
                      ) : (
                        <div className="flex flex-col items-center justify-center text-center mb-3 py-4">
                          <div className="flex h-20 w-20 items-center justify-center rounded-lg border border-dashed border-gray-300 bg-white text-gray-400 mb-2">
                            <UserPlus className="h-8 w-8" />
                          </div>
                          <p className="text-sm font-medium text-gray-500">
                            Empty slot
                          </p>
                          <p className="text-xs text-gray-400 mt-1">
                            Choose a character below
                          </p>
                        </div>
                      )}

                      {char && (
                        <div className="text-xs text-gray-600 space-y-1 mb-3 px-1 flex-1">
                          <p>
                            <span className="font-medium">Weapon:</span>{" "}
                            {char.weapon
                              ? `${formatWeaponDisplayName(char.weapon.key)} (Lv. ${char.weapon.level}, R${char.weapon.refinement})`
                              : "None"}
                          </p>
                          <p>
                            <span className="font-medium">Artifacts:</span>{" "}
                            {char.artifacts && char.artifacts.length > 0
                              ? `${char.artifacts.length} equipped`
                              : "None"}
                          </p>
                        </div>
                      )}

                      <Select
                        value={showcaseKeys[i] ?? "__none__"}
                        onValueChange={(v) =>
                          setShowcaseSlot(i, v === "__none__" ? null : v)
                        }
                      >
                        <SelectTrigger className="mt-auto h-9 text-xs">
                          <SelectValue
                            placeholder={
                              char ? "Change character" : "Choose character"
                            }
                          />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="__none__">
                            {char ? "Clear slot" : "Choose character"}
                          </SelectItem>
                          {getOptionsForSlot(i).map((c) => (
                            <SelectItem key={c.key} value={c.key}>
                              {formatCharacterDisplayName(c.key)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="weapons">
          <Card>
            <CardHeader>
              <CardTitle>Top Weapons</CardTitle>
              <CardDescription>Highest level weapons</CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[300px]">
                {topWeapons.length > 0 ? (
                  <ul>
                    {topWeapons.map((weapon, index) => (
                      <li key={index} className="mb-2">
                        <span className="font-bold">{formatWeaponDisplayName(weapon.key)}</span> - Level{" "}
                        {weapon.level}, Refinement {weapon.refinement}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>No weapon data available. Please upload a JSON file.</p>
                )}
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="materials">
          <Card>
            <CardHeader>
              <CardTitle>Material Inventory</CardTitle>
              <CardDescription>Top materials owned</CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[300px]">
                {data.materials && Object.keys(data.materials).length > 0 ? (
                  <ul>
                    {Object.entries(data.materials)
                      .sort(([, a], [, b]) => b - a)
                      .slice(0, 20)
                      .map(([material, count], index) => (
                        <li key={index} className="mb-2">
                          <span className="font-bold">{formatMaterialDisplayName(material)}</span>: {count}
                        </li>
                      ))}
                  </ul>
                ) : (
                  <p>No material data available. Please upload a JSON file.</p>
                )}
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
