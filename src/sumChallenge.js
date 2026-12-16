export class SumChallenge {
  constructor(wave, actionType = "summon") {
    this.wave = wave;
    this.actionType = actionType; // "summon" | "upgrade"
    this.countedSet = new Set(); // Fichas tocadas por el niño para contar
    this.feedback = "";
    this.feedbackColor = "#e2e8f0";

    const { a, b } = this.generateOperands(wave);
    this.a = a;
    this.b = b;
    this.answer = a + b;
    this.useTenFrame = wave === 2;
    this.options = this.buildOptions(this.answer);
  }

  generateOperands(wave) {
    if (wave === 1) {
      // Oleada 1: sumas pequeñas hasta 6 (ej. 2+1, 3+2, 4+1)
      const a = 1 + Math.floor(Math.random() * 3); // 1..3
      const b = 1 + Math.floor(Math.random() * 3); // 1..3
      return { a, b };
    }

    if (wave === 2) {
      // Oleada 2: sumas hasta 10 y dobles sencillos (ej. 3+3, 4+4, 5+3)
      if (Math.random() < 0.45) {
        const d = 2 + Math.floor(Math.random() * 4); // 2..5
        return { a: d, b: d };
      }
      const a = 3 + Math.floor(Math.random() * 3); // 3..5
      const b = 2 + Math.floor(Math.random() * 4); // 2..5
      return { a, b };
    }

    // Oleada 3: sumas hasta 14
    const a = 5 + Math.floor(Math.random() * 4); // 5..8
    const b = 3 + Math.floor(Math.random() * 4); // 3..6
    return { a, b };
  }

  buildOptions(correct) {
    const set = new Set([correct]);
    const offsets = [-2, -1, 1, 2];

    while (set.size < 3) {
      const delta = offsets[Math.floor(Math.random() * offsets.length)];
      const candidate = correct + delta;
      if (candidate >= 2 && candidate <= 16) {
        set.add(candidate);
      }
    }

    return Array.from(set).sort((x, y) => x - y);
  }

  toggleToken(index) {
    if (this.countedSet.has(index)) {
      this.countedSet.delete(index);
    } else {
      this.countedSet.add(index);
    }
  }

  checkAnswer(selected) {
    if (selected === this.answer) {
      this.feedback = `¡Muy bien! ${this.a} + ${this.b} = ${this.answer}`;
      this.feedbackColor = "#4ade80";
      return true;
    }

    this.feedback = "Casi, toca cada ficha para contar juntos";
    this.feedbackColor = "#fbbf24";
    return false;
  }
}