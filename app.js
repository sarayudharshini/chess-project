/* app.js
   Basic chess UI + move rules (no check/checkmate/castling/en-passant).
   Save as app.js and load with defer in index.html.
*/

const PIECE_UNICODE = {
  wK: '♔', wQ: '♕', wR: '♖', wB: '♗', wN: '♘', wP: '♙',
  bK: '♚', bQ: '♛', bR: '♜', bB: '♝', bN: '♞', bP: '♟︎'
};

const boardEl = document.getElementById('board');
const turnEl = document.getElementById('turn');
let board = createEmptyBoard();
let selected = null;
let validTargets = [];
let flipped = false;
let history = [];
let currentTurn = 'w';

function createEmptyBoard(){
  return Array.from({length:8},()=>Array(8).fill(''));
}

function resetBoard(){
  board = createEmptyBoard();
  const backRank = ['R','N','B','Q','K','B','N','R'];
  for(let c=0;c<8;c++){
    board[0][c] = 'b' + backRank[c];
    board[1][c] = 'bP';
    board[6][c] = 'wP';
    board[7][c] = 'w' + backRank[c];
  }
  currentTurn = 'w';
  selected = null;
  validTargets = [];
  history = [];
  render();
}

function render(){
  boardEl.innerHTML = '';
  for(let r=0;r<8;r++){
    for(let c=0;c<8;c++){
      const rr = flipped ? 7 - r : r;
      const cc = flipped ? 7 - c : c;
      const sq = document.createElement('div');
      sq.className = 'square ' + (((r + c) & 1) ? 'sq-dark' : 'sq-light');
      sq.dataset.r = rr; sq.dataset.c = cc;
      const piece = board[rr][cc];
      sq.textContent = piece ? (PIECE_UNICODE[piece] || piece) : '';
      sq.onclick = onSquareClick;
      if(selected && selected[0] === rr && selected[1] === cc) sq.classList.add('selected');
      if(isInTargets(rr,cc) && board[rr][cc] === '') sq.classList.add('move-target');
      if(isInTargets(rr,cc) && board[rr][cc] !== '') sq.classList.add('capture-target');
      boardEl.appendChild(sq);
    }
  }
  turnEl.textContent = 'Turn: ' + (currentTurn === 'w' ? 'White' : 'Black');
}

function isInTargets(r,c){
  return validTargets.some(t => t[0] === r && t[1] === c);
}

function onSquareClick(e){
  const r = parseInt(e.currentTarget.dataset.r,10);
  const c = parseInt(e.currentTarget.dataset.c,10);
  const piece = board[r][c];
  if(piece && piece[0] === currentTurn){
    selected = [r,c];
    validTargets = generateMovesForPiece(r,c);
    render();
    return;
  }
  if(selected && isInTargets(r,c)){
    const from = selected;
    makeMove(from[0], from[1], r, c);
    selected = null;
    validTargets = [];
    render();
    return;
  }
  selected = null;
  validTargets = [];
  render();
}

function pushHistory(){
  const copy = board.map(row => row.slice());
  history.push({board:copy, turn:currentTurn});
  if(history.length > 200) history.shift();
}
function undo(){
  if(history.length === 0) return;
  const last = history.pop();
  board = last.board;
  currentTurn = last.turn;
  selected = null; validTargets = [];
  render();
}

function makeMove(fr,fc,tr,tc){
  pushHistory();
  const piece = board[fr][fc];
  board[tr][tc] = piece;
  board[fr][fc] = '';
  // basic promotion: auto to queen
  if(piece[1] === 'P'){
    if((piece[0] === 'w' && tr === 0) || (piece[0] === 'b' && tr === 7)){
      board[tr][tc] = piece[0] + 'Q';
    }
  }
  currentTurn = (currentTurn === 'w') ? 'b' : 'w';
}

// ========== Move generation ==========
function generateMovesForPiece(r,c){
  const piece = board[r][c];
  if(!piece) return [];
  const color = piece[0];
  const type = piece[1];
  const moves = [];
  const dir = (color === 'w') ? -1 : 1;
  const onBoard = (rr,cc) => rr >= 0 && rr < 8 && cc >= 0 && cc < 8;
  const isEmpty = (rr,cc) => onBoard(rr,cc) && board[rr][cc] === '';
  const isEnemy = (rr,cc) => onBoard(rr,cc) && board[rr][cc] && board[rr][cc][0] !== color;
  const isFriend = (rr,cc) => onBoard(rr,cc) && board[rr][cc] && board[rr][cc][0] === color;

  if(type === 'P'){
    if(isEmpty(r + dir, c)) moves.push([r + dir, c]);
    const startRow = (color === 'w') ? 6 : 1;
    if(r === startRow && isEmpty(r + dir, c) && isEmpty(r + 2*dir, c)) moves.push([r + 2*dir, c]);
    for(const dc of [-1,1]){
      const rr = r + dir, cc = c + dc;
      if(isEnemy(rr,cc)) moves.push([rr,cc]);
    }
    return moves;
  }

  if(type === 'N'){
    const deltas = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
    for(const [dr,dc] of deltas){
      const rr=r+dr, cc=c+dc;
      if(onBoard(rr,cc) && !isFriend(rr,cc)) moves.push([rr,cc]);
    }
    return moves;
  }

  if(type === 'B' || type === 'R' || type === 'Q'){
    const dirs = [];
    if(type === 'B' || type === 'Q'){
      dirs.push([-1,-1],[-1,1],[1,-1],[1,1]);
    }
    if(type === 'R' || type === 'Q'){
      dirs.push([-1,0],[1,0],[0,-1],[0,1]);
    }
    for(const [dr,dc] of dirs){
      let rr=r+dr, cc=c+dc;
      while(onBoard(rr,cc)){
        if(isEmpty(rr,cc)){ moves.push([rr,cc]); }
        else { if(isEnemy(rr,cc)) moves.push([rr,cc]); break; }
        rr += dr; cc += dc;
      }
    }
    return moves;
  }

  if(type === 'K'){
    for(let dr=-1; dr<=1; dr++){
      for(let dc=-1; dc<=1; dc++){
        if(dr===0 && dc===0) continue;
        const rr=r+dr, cc=c+dc;
        if(onBoard(rr,cc) && !isFriend(rr,cc)) moves.push([rr,cc]);
      }
    }
    return moves;
  }

  return moves;
}

function suggestMoves(){
  if(!selected) return alert('Select a piece first');
  validTargets = generateMovesForPiece(selected[0], selected[1]);
  render();
}

// ========== Buttons ==========
document.getElementById('btn-reset').onclick = resetBoard;
document.getElementById('btn-flip').onclick = () => { flipped = !flipped; render(); };
document.getElementById('btn-suggest').onclick = suggestMoves;
document.getElementById('btn-undo').onclick = undo;

resetBoard();
