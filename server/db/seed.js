require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('./database');

function seed() {
  console.log('Resetting SkillSwap database...');

  db.exec('PRAGMA foreign_keys = OFF;');
  const tables = [
    'notifications',
    'friendships',
    'messages',
    'session_participants',
    'trust_events',
    'reports',
    'credit_transactions',
    'reviews',
    'sessions',
    'user_skills',
    'skills',
    'users',
  ];
  for (const t of tables) {
    try {
      db.prepare(`DELETE FROM ${t}`).run();
    } catch {}
  }
  try {
    db.prepare('DELETE FROM sqlite_sequence').run();
  } catch {}
  db.exec('PRAGMA foreign_keys = ON;');

  // Seed Skills across all 7 categories
  const skillData = [
    ['Python Programming', 'Tech'],
    ['React & Web Dev', 'Tech'],
    ['Data Structures & Algorithms', 'Tech'],
    ['UI/UX Design (Figma)', 'Creative'],
    ['Digital Photography', 'Creative'],
    ['Video Editing', 'Creative'],
    ['Conversational Spanish', 'Languages'],
    ['Japanese (JLPT N5-N3)', 'Languages'],
    ['French Conversation', 'Languages'],
    ['Calculus & Linear Algebra', 'Academics'],
    ['Academic Essay Writing', 'Academics'],
    ['Organic Chemistry', 'Academics'],
    ['Acoustic Guitar', 'Music'],
    ['Music Theory & Piano', 'Music'],
    ['Vocal Coaching', 'Music'],
    ['Strength & Mobility', 'Fitness'],
    ['Beginner Yoga', 'Fitness'],
    ['Running & Endurance', 'Fitness'],
    ['Public Speaking', 'Soft Skills'],
    ['Technical Interview Prep', 'Soft Skills'],
    ['Time Management & Study Habits', 'Soft Skills'],
  ];

  const insertSkill = db.prepare('INSERT INTO skills (name, category) VALUES (?, ?)');
  for (const [name, category] of skillData) {
    insertSkill.run(name, category);
  }

  // Create only the Admin account: Rudra
  const adminPassword = process.env.ADMIN_PASSWORD || 'Rudra@123';
  const passwordHash = bcrypt.hashSync(adminPassword, 10);

  db.prepare(
    `INSERT INTO users (name, username, email, password_hash, college, bio, email_verified, is_admin, time_credits, trust_score, trust_level)
     VALUES ('Rudra', 'Rudra', 'rudra@admin.local', ?, 'SkillSwap Admin', 'Platform Administrator', 1, 1, 100, 100, 4)`
  ).run(passwordHash);

  console.log('Database reset complete!');
  console.log(`Admin account created -> Username: Rudra | Password: ${adminPassword}`);
}

seed();
