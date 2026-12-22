import mongoose from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

function badRequest(message: string) {
  return Object.assign(new Error(message), { status: 400 });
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
  return [];
}

export async function suggestWorkouts(_userEmail: string) {
  return Workout.find().limit(1).lean();
}

export { User };
