export const SELECTORS = {
  startButton: 'text=Start Speedrun',
  puzzleCounter: 'text=/Puzzle\\s*\\d+\\/10/i',
  tileButtons: 'button:has-text(/^[0-9]+$/)',
  opPlus: 'button:has-text("+")',
  opMinus: 'button:has-text("-")',
  opMul: 'button:has-text("*")',
  opDiv: 'button:has-text("/")',
  modalOk: 'button:has-text("OK")',
};

export const opToSelector = (op: '+' | '-' | '*' | '/'): string => {
  switch (op) {
    case '+':
      return SELECTORS.opPlus;
    case '-':
      return SELECTORS.opMinus;
    case '*':
      return SELECTORS.opMul;
    case '/':
      return SELECTORS.opDiv;
  }
};
