#!/bin/sh
# 由 test/icon.svg 產生 icons/*.png（需要 rsvg-convert：brew install librsvg）
cd "$(dirname "$0")/.." && for s in 16 32 48 128; do rsvg-convert -w $s -h $s test/icon.svg -o icons/$s.png; done
