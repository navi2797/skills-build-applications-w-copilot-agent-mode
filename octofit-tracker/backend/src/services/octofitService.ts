import mongoose from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

function badRequest(message: string) {
  return Object.assign(new Error(message), { status: 400 });
}

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function validObjectId(value: unknown): value is string {
  return typeof value === 'string' && mongoose.isValidObjectId(value);
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(_input: unknown) {
  const input = _input && typeof _input === 'object' ? _input as Record<string, unknown> : {};
  const { userId, teamId, type, minutes } = input;

  if (!validObjectId(userId) || !validObjectId(teamId)) {
    throw badRequest('A valid userId and teamId are required');
  }
  if (typeof type !== 'string' || type.trim().length === 0) {
    throw badRequest('A valid activity type is required');
  }
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes < 1) {
    throw badRequest('Minutes must be a positive number');
  }

  const [user, team] = await Promise.all([
    User.findById(userId).select('_id'),
    Team.findById(teamId).select('_id'),
  ]);
  if (!user || !team) {
    throw badRequest('The submitted user or team does not exist');
  }

  return Activity.create({
    user: user._id,
    team: team._id,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(_input: unknown) {
  const input = _input && typeof _input === 'object' ? _input as Record<string, unknown> : {};
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  const mascot = typeof input.mascot === 'string' ? input.mascot.trim() : '';
  const memberIds = Array.isArray(input.members) ? input.members : [];

  if (!name) {
    throw badRequest('A team name is required');
  }
  if (!mascot) {
    throw badRequest('A team mascot is required');
  }
  if (!memberIds.every(validObjectId)) {
    throw badRequest('Every team member must have a valid user ID');
  }

  const members = await User.find({ _id: { $in: memberIds } }).select('_id');
  if (members.length !== new Set(memberIds).size) {
    throw badRequest('Every team member must exist');
  }

  const team = await Team.create({
    name,
    mascot,
    members: members.map((member) => member._id),
  });
  await User.updateMany(
    { _id: { $in: members.map((member) => member._id) } },
    { $set: { team: team._id } },
  );
  return team;
}

export async function getLeaderboard() {
  const totals = await Activity.aggregate([
    { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
  ]);
  const teams = await Team.find({
    _id: { $in: totals.map((entry) => entry._id) },
  }).lean();
  const teamNames = new Map(teams.map((team) => [team._id.toString(), team.name]));

  return totals
    .map((entry) => ({
      teamName: teamNames.get(entry._id.toString()) ?? 'Unknown team',
      totalPoints: entry.totalPoints,
    }))
    .sort((a, b) => b.totalPoints - a.totalPoints || a.teamName.localeCompare(b.teamName))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(_userEmail: string) {
  const email = _userEmail.trim().toLowerCase();
  const user = await User.findOne({ email }).lean();
  if (!user) {
    throw Object.assign(new Error('User not found'), { status: 404 });
  }

  const recentActivity = await Activity.findOne({ user: user._id })
    .sort({ occurredAt: -1 })
    .lean();
  const focus = recentActivity?.type === 'run'
    ? 'endurance'
    : recentActivity?.type
      ? String(recentActivity.type)
      : user.fitnessGoal;

  const workout = await Workout.findOne({
    focus: { $regex: `^${escapeRegex(String(focus))}$`, $options: 'i' },
  }).lean();
  if (!workout) {
    return [];
  }

  const reason = recentActivity
    ? `Matches your recent ${recentActivity.type} activity and ${String(focus)} goal`
    : `Matches your ${String(focus)} fitness goal`;

  return [{ ...workout, reason }];
}

export { User };
