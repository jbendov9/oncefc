import type { Participant, PositionId, PositionResult, RankEntry } from "@/types/draft";

const PTS_WIN_POSITION    =  10;
const PTS_UNIQUE_BONUS    =   3;
const PTS_DUPLICATE_PENALTY = -5;

export function calcPositionResult(
  position: PositionId,
  participants: Participant[],
  votes: Record<string, string> // userId → playerName votado
): PositionResult {
  // 1. Agrupar picks: quién eligió qué en esta posición
  const pickCount: Record<string, string[]> = {}; // playerName → userIds
  for (const p of participants) {
    const pick = p.formation[position];
    if (!pick) continue;
    pickCount[pick] ??= [];
    pickCount[pick].push(p.userId);
  }

  // 2. Duplicados (2+) y únicos (1)
  const duplicates: string[] = [];
  const uniqueBonus: string[] = [];
  for (const userIds of Object.values(pickCount)) {
    if (userIds.length > 1) duplicates.push(...userIds);
    else                    uniqueBonus.push(...userIds);
  }

  // 3. Contar votos
  const voteCount: Record<string, number> = {};
  for (const playerName of Object.values(votes)) {
    voteCount[playerName] = (voteCount[playerName] ?? 0) + 1;
  }

  // 4. Ganador (más votos; empate → el sin duplicado gana)
  let winner: string | null = null;
  let maxVotes = 0;
  for (const [player, count] of Object.entries(voteCount)) {
    if (count > maxVotes) {
      maxVotes = count;
      winner = player;
    } else if (count === maxVotes && winner) {
      const winnerDupe     = (pickCount[winner] ?? []).some((u) => duplicates.includes(u));
      const challengerDupe = (pickCount[player] ?? []).some((u) => duplicates.includes(u));
      if (!challengerDupe && winnerDupe) winner = player;
    }
  }

  const winnerUserIds = winner ? (pickCount[winner] ?? []) : [];

  // 5. Calcular delta de puntos por participante
  const pointsAwarded: Record<string, number> = {};
  for (const p of participants) {
    let pts = 0;
    if (winnerUserIds.includes(p.userId))  pts += PTS_WIN_POSITION;
    if (duplicates.includes(p.userId))     pts += PTS_DUPLICATE_PENALTY;
    if (uniqueBonus.includes(p.userId))    pts += PTS_UNIQUE_BONUS;
    pointsAwarded[p.userId] = pts;
  }

  return { position, winner, winnerUserIds, duplicates, uniqueBonus, votes: voteCount, pointsAwarded };
}

export function applyPositionResult(participants: Participant[], result: PositionResult): void {
  for (const p of participants) {
    p.points += result.pointsAwarded[p.userId] ?? 0;
  }
}

export function buildRanking(participants: Participant[]): RankEntry[] {
  return [...participants]
    .sort((a, b) => b.points - a.points)
    .map((p, i) => ({ userId: p.userId, username: p.username, points: p.points, rank: i + 1 }));
}
