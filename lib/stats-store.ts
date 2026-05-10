import fs from "fs/promises"
import path from "path"

export interface RawStats {
  verifiedTutors: number
  totalParents: number
  citiesCovered: number
  bookingsCompleted: number
  // Internal field to keep track of unique cities (not exposed over the API)
  cities?: string[]
}

const defaultStats: RawStats = {
  verifiedTutors: 0,
  totalParents: 0,
  citiesCovered: 0,
  bookingsCompleted: 0,
  cities: [],
}

const statsFilePath = path.join(process.cwd(), "data", "stats.json")

async function ensureStatsFile(): Promise<void> {
  try {
    await fs.access(statsFilePath)
  } catch {
    const dir = path.dirname(statsFilePath)
    await fs.mkdir(dir, { recursive: true })
    await fs.writeFile(statsFilePath, JSON.stringify(defaultStats, null, 2), "utf8")
  }
}

export async function readStats(): Promise<RawStats> {
  await ensureStatsFile()
  const raw = await fs.readFile(statsFilePath, "utf8")
  try {
    const parsed = JSON.parse(raw) as Partial<RawStats>
    return {
      ...defaultStats,
      ...parsed,
      cities: Array.isArray(parsed.cities) ? parsed.cities : defaultStats.cities,
    }
  } catch {
    // If parsing fails, reset to defaults
    await fs.writeFile(statsFilePath, JSON.stringify(defaultStats, null, 2), "utf8")
    return { ...defaultStats }
  }
}

export async function writeStats(stats: RawStats): Promise<void> {
  const payload: RawStats = {
    ...defaultStats,
    ...stats,
    cities: Array.isArray(stats.cities) ? stats.cities : defaultStats.cities,
  }
  await ensureStatsFile()
  await fs.writeFile(statsFilePath, JSON.stringify(payload, null, 2), "utf8")
}

export async function incrementStats(options: {
  verifiedTutorsDelta?: number
  totalParentsDelta?: number
  bookingsCompletedDelta?: number
  cityForVerifiedTutor?: string | null
}): Promise<RawStats> {
  const stats = await readStats()

  if (typeof options.verifiedTutorsDelta === "number") {
    stats.verifiedTutors = Math.max(0, stats.verifiedTutors + options.verifiedTutorsDelta)
  }

  if (typeof options.totalParentsDelta === "number") {
    stats.totalParents = Math.max(0, stats.totalParents + options.totalParentsDelta)
  }

  if (typeof options.bookingsCompletedDelta === "number") {
    stats.bookingsCompleted = Math.max(0, stats.bookingsCompleted + options.bookingsCompletedDelta)
  }

  if (options.cityForVerifiedTutor) {
    const currentCities = Array.isArray(stats.cities) ? stats.cities : []
    if (!currentCities.includes(options.cityForVerifiedTutor)) {
      currentCities.push(options.cityForVerifiedTutor)
      stats.cities = currentCities
      stats.citiesCovered = currentCities.length
    } else {
      stats.cities = currentCities
      stats.citiesCovered = currentCities.length
    }
  }

  await writeStats(stats)
  return stats
}

