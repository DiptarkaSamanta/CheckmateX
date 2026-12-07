# CheckmateX ♟️🌈

[![Play Live on GitHub Pages](https://img.shields.io/badge/🎮_PLAY_LIVE_GAME-diptarkasamanta.github.io%2FCheckmateX-10B981?style=for-the-badge)](https://diptarkasamanta.github.io/CheckmateX/)

👉 **Play the Live Game Here:** **[https://diptarkasamanta.github.io/CheckmateX/](https://diptarkasamanta.github.io/CheckmateX/)**

---

## 🖼️ In-Game Preview

![CheckmateX In-Game View](./public/assets/aistudio/image_078a242f.png)

---

## 📖 About CheckmateX

**CheckmateX** is an interactive 3D chess-logic puzzle game built with **React**, **Three.js**, **TypeScript**, and **Tailwind CSS**. Every colored territory on the 3D board belongs to a specific colored chess piece (`King`, `Queen`, `Rook`, `Bishop`, `Knight`, or `Pawn`), and your goal is to place each piece into its matching colored territory so that **no piece can attack any other piece**.

---

## ✨ Features

- **100 Unique-Solution Campaign Levels**: Progress across 5 themed worlds from **3×3 Starter Park** to **8×8 Grandmaster Arena**, with every level verified by a solver to guarantee a single logical solution.
- **Unlimited Custom Puzzle Generator**: Generate new unique-solution 3D puzzles on the fly for any board size from `3×3` to `8×8`.
- **Interactive 3D Sunny Park Arena**:
  - Sculpted 3D Staunton chess pieces with clear side silhouettes.
  - 3D terracotta brick walls that block sliding line-of-sight attacks (`Rook`, `Bishop`, `Queen`) while `Knights` can jump over them.
  - 4 camera views: **3D Tilt**, **Side View**, **Top**, and **Iso**, plus smooth orbit & zoom controls.
- **5×5 Movement Preview Popover**: Hover or tap any piece in the bottom toolbox to view a 5×5 mini-board showing its exact attack pattern (auto-hides after 3 seconds).
- **Mobile & Desktop Drag-and-Drop**: Drag pieces directly onto the 3D board or tap-to-place. Mobile view automatically switches to a compact icon-only dock so the 3D board stays front and center.
- **Auto-X & Manual X Elimination Markers**: Automatically visualize attacked squares with 3D `X` markers or toggle your own deduction marks.
- **Custom CheckmateX Theme Soundtrack & SFX**: Loops the custom *CheckmateX Theme* background soundtrack along with Web Audio API sound effects.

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

## 🌐 How to Make Your GitHub Website Live (No Node.js Needed)

A complete, ready-to-play **pure static HTML/CSS/JS build** of **CheckmateX** is pre-bundled inside the **`/docs`** folder of this repository:

1. Push/sync this project to your GitHub repository (`CheckmateX`).
2. On your GitHub repository page, go to **Settings → Pages**.
3. Under **Build and deployment → Source**:
   - Choose **Deploy from a branch**
   - Under **Branch**, select **`main`** and folder **`/docs`** (or `/ (root)`), then click **Save**.
4. Open **[https://diptarkasamanta.github.io/CheckmateX/](https://diptarkasamanta.github.io/CheckmateX/)** to play live!
