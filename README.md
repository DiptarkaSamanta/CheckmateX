# Chessdoku 3D ♟️🌈

[![Play Live on GitHub Pages](https://img.shields.io/badge/🎮_PLAY_LIVE_GAME-diptarkasamanta.github.io%2FCheckmateX-10B981?style=for-the-badge)](https://diptarkasamanta.github.io/CheckmateX/)

👉 **Play the Live Game Here:** **[https://diptarkasamanta.github.io/CheckmateX/](https://diptarkasamanta.github.io/CheckmateX/)**

---

## 🖼️ In-Game Preview

![Chessdoku 3D Daylight Park Preview](./public/assets/chessdoku-preview.svg)

| 3D Interactive Board & Piece Tray | Color Territories & Brick Walls |
| :---: | :---: |
| ![Chessdoku 3D Gameplay](./public/assets/aistudio/image_b000be61.png) | ![Chessdoku Concept](./public/assets/aistudio/images_a9f1b068.jpg) |

---

## 📖 About the Game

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

## 🌐 Deploying & Playing on GitHub Pages

The game is live at **[https://diptarkasamanta.github.io/CheckmateX/](https://diptarkasamanta.github.io/CheckmateX/)**.

Both `package-lock.json` and `.github/workflows/deploy.yml` are included in the repository so GitHub Actions automatically builds and deploys the `dist/` bundle to GitHub Pages on every push to `main`.

---

## 💻 Run Locally on Your Computer

```bash
# 1. Install dependencies
npm install

# 2. Start the local development server
npm run dev
```

Then open `http://localhost:3000` in your browser.
