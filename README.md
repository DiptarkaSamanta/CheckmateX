# Chessdoku 3D ♟️🌈

**Chessdoku 3D** is an interactive 3D chess-logic puzzle game built with **React**, **Three.js**, **TypeScript**, and **Tailwind CSS**. Every colored territory on the board belongs to a specific colored chess piece (`King`, `Queen`, `Rook`, `Bishop`, `Knight`, or `Pawn`), and your goal is to place each piece into its matching colored territory so that **no piece can attack any other piece**.

---

## ✨ Features

- **100 Unique-Solution Campaign Levels**: Progress across 5 themed worlds from **3×3 Starter Park** to **8×8 Grandmaster Arena**, every level verified by a backtracking solver to guarantee a single logical solution.
- **Unlimited Custom Puzzle Generator**: Generate new unique-solution 3D puzzles on the fly for any board size from `3×3` to `8×8`.
- **Interactive 3D Sunny Park Arena**:
  - Sculpted 3D Staunton chess pieces with clear side silhouettes.
  - 3D terracotta brick walls that block sliding line-of-sight attacks (`Rook`, `Bishop`, `Queen`) while `Knights` can jump over them.
  - 4 camera views: **3D Tilt**, **Side View**, **Top**, and **Iso**, plus smooth orbit & zoom controls.
- **5×5 Movement Preview Popover**: Hover or tap any piece in the bottom toolbox to view a 5×5 mini-board showing its exact attack pattern (auto-hides after 3 seconds).
- **Mobile & Desktop Drag-and-Drop**: Drag pieces directly onto the 3D board or tap-to-place. Mobile view automatically switches to a compact icon-only dock so the 3D board stays front and center.
- **Auto-X & Manual X Elimination Markers**: Automatically visualize attacked squares with 3D `X` markers or toggle your own deduction marks.
- **Custom Soundtrack & Procedural SFX**: Loops the custom *ChessDoku Theme* background soundtrack along with Web Audio API sound effects.

---

## 🎮 How to Play

1. **One Piece Per Color Territory**: Look at the bottom tray—each colored chess piece must be placed on a tile of the **same color** on the 3D board.
2. **Zero Mutual Attacks**: No placed piece may attack any other placed piece on the board according to standard chess attack rules:
   - **King**: Attacks 1 square in all 8 directions.
   - **Queen**: Slides any distance horizontally, vertically, or diagonally (blocked by brick walls).
   - **Rook**: Slides any distance horizontally or vertically (blocked by brick walls).
   - **Bishop**: Slides any distance diagonally (blocked by brick walls).
   - **Knight**: Jumps in an L-shape (`2×1` or `1×2`) and leaps over brick walls.
   - **Pawn**: Attacks 1 square diagonally forward (toward the top of the board).
3. **Brick Walls & X-Markers**: 3D brick walls block sliding attacks. Use **Auto-X** or **Mark X** to cross out squares that are under attack or impossible.

---

## 🌐 How to Play This Game Live on GitHub (GitHub Pages)

This project is pre-configured with relative asset paths (`base: './'`) and an automated GitHub Actions deployment workflow (`.github/workflows/deploy.yml`) so you can play it directly in your browser on a **GitHub Pages** website (`https://<your-username>.github.io/<repo-name>/`).

### Step-by-Step Guide to Host & Play on GitHub

1. **Push or Upload the Project to GitHub**:
   - Export or download this project from AI Studio (or push directly to a new GitHub repository named e.g. `chessdoku-3d`).
   - Make sure the `.github/workflows/deploy.yml` file is included in your repository on the `main` (or `master`) branch.
2. **Enable GitHub Pages in Your Repository**:
   - Open your repository on **github.com**.
   - Click **Settings** (top tab bar) → **Pages** (left sidebar).
   - Under **Build and deployment** → **Source**, select **GitHub Actions** from the dropdown menu.
3. **Wait ~60 Seconds for the Automatic Build**:
   - Click the **Actions** tab at the top of your GitHub repository.
   - You will see the **"Deploy Chessdoku 3D to GitHub Pages"** workflow running (if it hasn't run yet, click **Deploy Chessdoku 3D to GitHub Pages** → **Run workflow**).
4. **Play Your Game Live!**:
   - Once the workflow turns green, GitHub will display your live playable URL under **Settings → Pages** (and on the Actions deployment card):
     ```text
     https://<your-github-username>.github.io/<your-repo-name>/
     ```
   - Open that link on any desktop or mobile browser to play **Chessdoku 3D**!

---

## 💻 Run Locally on Your Computer

```bash
# 1. Install dependencies
npm install

# 2. Start the local development server
npm run dev
```

Then open `http://localhost:3000` in your browser.
