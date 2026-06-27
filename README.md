<<<<<<< HEAD
# TransferBuddy-AI
=======
# TransferBuddy-AI (AI Transfer Assistant Website)

An AI-driven platform designed to act as an intelligent transfer counselor, helping students navigate their academic transfer paths. This repository contains the complete frontend and backend implementation, built around Figma designs and powered by advanced AI models.

---

## 🚀 Features

* **AI Transfer Counselor:** Upgraded to leverage the **Gemini 2.5 Pro** model for highly accurate, context-aware academic guidance.
* **Robust Authentication:** Secure user authentication powered by **Supabase + Google OAuth** (migrated from Auth0).
* **Modern UI Components:** Styled beautifully using a custom Shadcn theme (`default_shadcn_theme.css`) and responsive layout paradigms.
* **Express Backend:** Includes an integrated Express.js server to handle user persistence, schemas, and AI endpoint orchestrations.

---

## 🛠️ Tech Stack

* **Frontend Framework:** React with TypeScript, bundled via Vite.
* **Styling:** Tailwind CSS / Shadcn UI
* **Backend Server:** Express.js
* **Database & Auth:** Supabase (PostgreSQL schema included) + Google OAuth
* **AI Engine:** Google Gemini 2.5 Pro

---

## 📁 Repository Structure

```text
├── .vite/                # Vite dependency cache
├── guidelines/           # System instructions and prompt guidelines
├── src/                  # React frontend components and logic
├── .env.example          # Template for environment variables
├── default_shadcn_theme.css  # Global UI theme styles
├── index.html            # Main HTML entry point
├── pnpm-workspace.yaml   # Workspace management configuration
├── supabase-schema.sql   # Database tables and relations setup
└── tsconfig.json         # TypeScript configuration
```
---

## Getting Started

Follow these steps to set up and run the project locally.

Prerequisites
Make sure you have Node.js and a package manager (like npm or pnpm) installed.

1- Clone the Repository & Install Dependencies
```
# Clone the repository (make sure to checkout the demo branch if needed)
git clone [https://github.com/NathanRivera1/TransferBuddy-AI.git](https://github.com/NathanRivera1/TransferBuddy-AI.git)
cd TransferBuddy-AI

# Install required dependencies
npm install
```

2- Configure Environment Variables

Create a .env file in the root directory by copying the provided example:

```
cp .env.example .env
```

3- Initialize the Database

Import the SQL structure provided in supabase-schema.sql into your Supabase SQL editor to provision the necessary tables for user profiles and session history.

4- Run the Development Server

```
npm run dev
```

Your local server will start, typically mapping to http://localhost:5173
>>>>>>> 8a162b2687ad2550bfa9065a32b153143836358d
