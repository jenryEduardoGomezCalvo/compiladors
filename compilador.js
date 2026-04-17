'use strict';
const fs = require('fs');

// ============================================================
// TIPOS DE TOKENS
// ============================================================
const TT = {
  SI:'SI', SINO:'SINO', MIENTRAS:'MIENTRAS', HACER:'HACER', PARA:'PARA',
  CAMBIAR:'CAMBIAR', CASO:'CASO', DEFECTO:'DEFECTO', IMPRIMIR:'IMPRIMIR',
  LEER:'LEER', ENTERO:'ENTERO', DECIMAL:'DECIMAL', CADENA_TIPO:'CADENA_TIPO',
  VERDADERO:'VERDADERO', FALSO:'FALSO',
  NUM_ENTERO:'NUM_ENTERO', NUM_DECIMAL:'NUM_DECIMAL', CADENA:'CADENA', ID:'ID',
  MAS:'MAS', MENOS:'MENOS', MULT:'MULT', DIV:'DIV',
  ASIG:'ASIG', MAYOR:'MAYOR', MENOR:'MENOR',
  MAYOR_IGUAL:'MAYOR_IGUAL', MENOR_IGUAL:'MENOR_IGUAL',
  IGUAL:'IGUAL', DIFERENTE:'DIFERENTE', AND:'AND', OR:'OR', NOT:'NOT',
  SEMICOLON:'SEMICOLON', LPAREN:'LPAREN', RPAREN:'RPAREN',
  LBRACE:'LBRACE', RBRACE:'RBRACE', COLON:'COLON', COMMA:'COMMA', EOF:'EOF'
};

const PALABRAS = new Set([
  'si','sino','mientras','hacer','para','cambiar','caso','defecto',
  'imprimir','leer','entero','decimal','cadena','verdadero','falso'
]);

const KEYWORD_MAP = {
  si:TT.SI, sino:TT.SINO, mientras:TT.MIENTRAS, hacer:TT.HACER, para:TT.PARA,
  cambiar:TT.CAMBIAR, caso:TT.CASO, defecto:TT.DEFECTO, imprimir:TT.IMPRIMIR,
  leer:TT.LEER, entero:TT.ENTERO, decimal:TT.DECIMAL, cadena:TT.CADENA_TIPO,
  verdadero:TT.VERDADERO, falso:TT.FALSO
};

class Token {
  constructor(type, value, line, col) {
    this.type = type; this.value = value; this.line = line; this.col = col;
  }
  toString() { return `Token(${this.type}, ${JSON.stringify(this.value)}, L${this.line}:${this.col})`; }
}

// ============================================================
// FASE 1: LEXER - ANÁLISIS LÉXICO
// ============================================================
class Lexer {
  constructor(source) {
    this.src = source; this.pos = 0; this.line = 1; this.col = 1;
    this.tokens = []; this.errors = [];
  }

  peek(offset = 0) {
    const i = this.pos + offset;
    return i < this.src.length ? this.src[i] : null;
  }

  advance() {
    const ch = this.src[this.pos++];
    if (ch === '\n') { this.line++; this.col = 1; } else { this.col++; }
    return ch;
  }

  skipWhitespaceAndComments() {
    while (this.pos < this.src.length) {
      const ch = this.peek();
      if (' \t\r\n'.includes(ch)) {
        this.advance();
      } else if (ch === '/' && this.peek(1) === '/') {
        while (this.pos < this.src.length && this.peek() !== '\n') this.advance();
      } else if (ch === '/' && this.peek(1) === '*') {
        this.advance(); this.advance();
        while (this.pos < this.src.length) {
          if (this.peek() === '*' && this.peek(1) === '/') { this.advance(); this.advance(); break; }
          this.advance();
        }
      } else break;
    }
  }

  readString() {
    const line = this.line, col = this.col;
    this.advance(); // "
    let str = '';
    while (this.pos < this.src.length && this.peek() !== '"') {
      if (this.peek() === '\\') {
        this.advance();
        const e = this.advance();
        str += e === 'n' ? '\n' : e === 't' ? '\t' : e;
      } else str += this.advance();
    }
    if (this.pos >= this.src.length)
      this.errors.push({ msg: 'Cadena no terminada', line, col });
    else this.advance(); // "
    return new Token(TT.CADENA, str, line, col);
  }

  readNumber() {
    const line = this.line, col = this.col;
    let num = '';
    while (this.pos < this.src.length && /[0-9]/.test(this.peek())) num += this.advance();
    if (this.peek() === '.' && this.peek(1) && /[0-9]/.test(this.peek(1))) {
      num += this.advance();
      while (this.pos < this.src.length && /[0-9]/.test(this.peek())) num += this.advance();
      return new Token(TT.NUM_DECIMAL, parseFloat(num), line, col);
    }
    return new Token(TT.NUM_ENTERO, parseInt(num), line, col);
  }

  readWord() {
    const line = this.line, col = this.col;
    let w = '';
    while (this.pos < this.src.length && /[a-zA-ZáéíóúÁÉÍÓÚñÑ_0-9]/.test(this.peek()))
      w += this.advance();
    const type = KEYWORD_MAP[w] || TT.ID;
    return new Token(type, w, line, col);
  }

  tokenize() {
    while (true) {
      this.skipWhitespaceAndComments();
      if (this.pos >= this.src.length) {
        this.tokens.push(new Token(TT.EOF, null, this.line, this.col));
        break;
      }
      const line = this.line, col = this.col;
      const ch = this.peek();

      if (ch === '"') { this.tokens.push(this.readString()); continue; }
      if (/[0-9]/.test(ch)) { this.tokens.push(this.readNumber()); continue; }
      if (/[a-zA-ZáéíóúÁÉÍÓÚñÑ_]/.test(ch)) { this.tokens.push(this.readWord()); continue; }

      this.advance();
      const ch2 = this.peek();

      if (ch === '+') { this.tokens.push(new Token(TT.MAS, '+', line, col)); }
      else if (ch === '-') { this.tokens.push(new Token(TT.MENOS, '-', line, col)); }
      else if (ch === '*') { this.tokens.push(new Token(TT.MULT, '*', line, col)); }
      else if (ch === '/') { this.tokens.push(new Token(TT.DIV, '/', line, col)); }
      else if (ch === '=') {
        if (ch2 === '=') { this.advance(); this.tokens.push(new Token(TT.IGUAL, '==', line, col)); }
        else this.tokens.push(new Token(TT.ASIG, '=', line, col));
      }
      else if (ch === '!') {
        if (ch2 === '=') { this.advance(); this.tokens.push(new Token(TT.DIFERENTE, '!=', line, col)); }
        else this.tokens.push(new Token(TT.NOT, '!', line, col));
      }
      else if (ch === '>') {
        if (ch2 === '=') { this.advance(); this.tokens.push(new Token(TT.MAYOR_IGUAL, '>=', line, col)); }
        else this.tokens.push(new Token(TT.MAYOR, '>', line, col));
      }
      else if (ch === '<') {
        if (ch2 === '=') { this.advance(); this.tokens.push(new Token(TT.MENOR_IGUAL, '<=', line, col)); }
        else this.tokens.push(new Token(TT.MENOR, '<', line, col));
      }
      else if (ch === '&' && ch2 === '&') { this.advance(); this.tokens.push(new Token(TT.AND, '&&', line, col)); }
      else if (ch === '|' && ch2 === '|') { this.advance(); this.tokens.push(new Token(TT.OR, '||', line, col)); }
      else if (ch === ';') { this.tokens.push(new Token(TT.SEMICOLON, ';', line, col)); }
      else if (ch === '(') { this.tokens.push(new Token(TT.LPAREN, '(', line, col)); }
      else if (ch === ')') { this.tokens.push(new Token(TT.RPAREN, ')', line, col)); }
      else if (ch === '{') { this.tokens.push(new Token(TT.LBRACE, '{', line, col)); }
      else if (ch === '}') { this.tokens.push(new Token(TT.RBRACE, '}', line, col)); }
      else if (ch === ':') { this.tokens.push(new Token(TT.COLON, ':', line, col)); }
      else if (ch === ',') { this.tokens.push(new Token(TT.COMMA, ',', line, col)); }
      else {
        this.errors.push({ msg: `Carácter desconocido: '${ch}'`, line, col });
      }
    }
    return { tokens: this.tokens, errors: this.errors };
  }
}

// ============================================================
// AST NODES
// ============================================================
function node(type, props) { return Object.assign({ type }, props); }

// ============================================================
// FASE 2: PARSER - ANÁLISIS SINTÁCTICO
// ============================================================
class Parser {
  constructor(tokens) {
    this.tokens = tokens; this.pos = 0; this.errors = [];
  }

  peek() { return this.tokens[this.pos]; }
  check(type) { return this.peek().type === type; }
  match(...types) { return types.includes(this.peek().type); }

  advance() { return this.tokens[this.pos++]; }

  consume(type) {
    const tok = this.peek();
    if (tok.type !== type)
      throw Object.assign(
        new Error(`[Línea ${tok.line}] Se esperaba '${type}' pero se encontró '${tok.type}' ("${tok.value}")`),
        { line: tok.line, col: tok.col }
      );
    return this.advance();
  }

  sync() {
    while (!this.check(TT.EOF) && !this.check(TT.SEMICOLON) && !this.check(TT.RBRACE))
      this.advance();
    if (this.check(TT.SEMICOLON)) this.advance();
  }

  parseProgram() {
    const body = [];
    while (!this.check(TT.EOF)) {
      try { body.push(this.parseStatement()); }
      catch (e) { this.errors.push(e); this.sync(); }
    }
    return node('Program', { body });
  }

  parseStatement() {
    const tok = this.peek();
    if (this.match(TT.ENTERO, TT.DECIMAL, TT.CADENA_TIPO)) return this.parseDecl();
    if (tok.type === TT.ID) return this.parseAssign();
    if (tok.type === TT.IMPRIMIR) return this.parsePrint();
    if (tok.type === TT.LEER) return this.parseRead();
    if (tok.type === TT.SI) return this.parseIf();
    if (tok.type === TT.MIENTRAS) return this.parseWhile();
    if (tok.type === TT.HACER) return this.parseDoWhile();
    if (tok.type === TT.PARA) return this.parseFor();
    if (tok.type === TT.CAMBIAR) return this.parseSwitch();
    throw Object.assign(
      new Error(`[Línea ${tok.line}] Instrucción inesperada: '${tok.value}'`),
      { line: tok.line }
    );
  }

  parseDecl() {
    const typeTok = this.advance();
    const varType = typeTok.value;
    const nameTok = this.consume(TT.ID);
    let init = null;
    if (this.check(TT.ASIG)) { this.advance(); init = this.parseExpr(); }
    this.consume(TT.SEMICOLON);
    return node('VarDecl', { varType, name: nameTok.value, init, line: typeTok.line });
  }

  parseAssign() {
    const nameTok = this.consume(TT.ID);
    this.consume(TT.ASIG);
    const value = this.parseExpr();
    this.consume(TT.SEMICOLON);
    return node('Assign', { name: nameTok.value, value, line: nameTok.line });
  }

  parsePrint() {
    const tok = this.consume(TT.IMPRIMIR);
    this.consume(TT.LPAREN);
    const expr = this.parseExpr();
    this.consume(TT.RPAREN);
    this.consume(TT.SEMICOLON);
    return node('Print', { expr, line: tok.line });
  }

  parseRead() {
    const tok = this.consume(TT.LEER);
    this.consume(TT.LPAREN);
    const nameTok = this.consume(TT.ID);
    this.consume(TT.RPAREN);
    this.consume(TT.SEMICOLON);
    return node('Read', { name: nameTok.value, line: tok.line });
  }

  parseIf() {
    const tok = this.consume(TT.SI);
    this.consume(TT.LPAREN);
    const condition = this.parseExpr();
    this.consume(TT.RPAREN);
    const thenBlock = this.parseBlock();
    let elseBlock = null;
    if (this.check(TT.SINO)) { this.advance(); elseBlock = this.parseBlock(); }
    return node('If', { condition, thenBlock, elseBlock, line: tok.line });
  }

  parseWhile() {
    const tok = this.consume(TT.MIENTRAS);
    this.consume(TT.LPAREN);
    const condition = this.parseExpr();
    this.consume(TT.RPAREN);
    const body = this.parseBlock();
    return node('While', { condition, body, line: tok.line });
  }

  parseDoWhile() {
    const tok = this.consume(TT.HACER);
    const body = this.parseBlock();
    this.consume(TT.MIENTRAS);
    this.consume(TT.LPAREN);
    const condition = this.parseExpr();
    this.consume(TT.RPAREN);
    this.consume(TT.SEMICOLON);
    return node('DoWhile', { condition, body, line: tok.line });
  }

  parseFor() {
    const tok = this.consume(TT.PARA);
    this.consume(TT.LPAREN);
    let init;
    if (this.match(TT.ENTERO, TT.DECIMAL, TT.CADENA_TIPO)) init = this.parseDecl();
    else init = this.parseAssign();
    const condition = this.parseExpr();
    this.consume(TT.SEMICOLON);
    const updName = this.consume(TT.ID);
    this.consume(TT.ASIG);
    const updVal = this.parseExpr();
    const update = node('Assign', { name: updName.value, value: updVal, line: updName.line });
    this.consume(TT.RPAREN);
    const body = this.parseBlock();
    return node('For', { init, condition, update, body, line: tok.line });
  }

  parseSwitch() {
    const tok = this.consume(TT.CAMBIAR);
    this.consume(TT.LPAREN);
    const expr = this.parseExpr();
    this.consume(TT.RPAREN);
    this.consume(TT.LBRACE);
    const cases = [];
    let defaultCase = null;
    while (!this.check(TT.RBRACE) && !this.check(TT.EOF)) {
      if (this.check(TT.CASO)) {
        this.advance();
        const value = this.parseExpr();
        this.consume(TT.COLON);
        const body = [];
        while (!this.match(TT.CASO, TT.DEFECTO, TT.RBRACE, TT.EOF))
          body.push(this.parseStatement());
        cases.push(node('Case', { value, body }));
      } else if (this.check(TT.DEFECTO)) {
        this.advance();
        this.consume(TT.COLON);
        const body = [];
        while (!this.match(TT.CASO, TT.RBRACE, TT.EOF))
          body.push(this.parseStatement());
        defaultCase = node('Default', { body });
      } else {
        throw Object.assign(
          new Error(`[Línea ${this.peek().line}] Se esperaba 'caso' o 'defecto'`),
          { line: this.peek().line }
        );
      }
    }
    this.consume(TT.RBRACE);
    return node('Switch', { expr, cases, defaultCase, line: tok.line });
  }

  parseBlock() {
    this.consume(TT.LBRACE);
    const body = [];
    while (!this.check(TT.RBRACE) && !this.check(TT.EOF))
      body.push(this.parseStatement());
    this.consume(TT.RBRACE);
    return node('Block', { body });
  }

  // --- Expresiones con precedencia ---
  parseExpr() { return this.parseOr(); }

  parseOr() {
    let left = this.parseAnd();
    while (this.check(TT.OR)) {
      const op = this.advance().value;
      left = node('BinaryOp', { op, left, right: this.parseAnd() });
    }
    return left;
  }

  parseAnd() {
    let left = this.parseEquality();
    while (this.check(TT.AND)) {
      const op = this.advance().value;
      left = node('BinaryOp', { op, left, right: this.parseEquality() });
    }
    return left;
  }

  parseEquality() {
    let left = this.parseRelational();
    while (this.match(TT.IGUAL, TT.DIFERENTE)) {
      const op = this.advance().value;
      left = node('BinaryOp', { op, left, right: this.parseRelational() });
    }
    return left;
  }

  parseRelational() {
    let left = this.parseAddSub();
    while (this.match(TT.MAYOR, TT.MENOR, TT.MAYOR_IGUAL, TT.MENOR_IGUAL)) {
      const op = this.advance().value;
      left = node('BinaryOp', { op, left, right: this.parseAddSub() });
    }
    return left;
  }

  parseAddSub() {
    let left = this.parseMulDiv();
    while (this.match(TT.MAS, TT.MENOS)) {
      const op = this.advance().value;
      left = node('BinaryOp', { op, left, right: this.parseMulDiv() });
    }
    return left;
  }

  parseMulDiv() {
    let left = this.parseUnary();
    while (this.match(TT.MULT, TT.DIV)) {
      const op = this.advance().value;
      left = node('BinaryOp', { op, left, right: this.parseUnary() });
    }
    return left;
  }

  parseUnary() {
    if (this.check(TT.MENOS)) { this.advance(); return node('UnaryOp', { op: '-', expr: this.parsePrimary() }); }
    if (this.check(TT.NOT))   { this.advance(); return node('UnaryOp', { op: '!', expr: this.parsePrimary() }); }
    return this.parsePrimary();
  }

  parsePrimary() {
    const tok = this.peek();
    if (tok.type === TT.NUM_ENTERO)  { this.advance(); return node('Literal', { value: tok.value, litType: 'entero' }); }
    if (tok.type === TT.NUM_DECIMAL) { this.advance(); return node('Literal', { value: tok.value, litType: 'decimal' }); }
    if (tok.type === TT.CADENA)      { this.advance(); return node('Literal', { value: tok.value, litType: 'cadena' }); }
    if (tok.type === TT.VERDADERO)   { this.advance(); return node('Literal', { value: true,  litType: 'booleano' }); }
    if (tok.type === TT.FALSO)       { this.advance(); return node('Literal', { value: false, litType: 'booleano' }); }
    if (tok.type === TT.ID) { this.advance(); return node('Identifier', { name: tok.value, line: tok.line }); }
    if (tok.type === TT.LPAREN) {
      this.advance();
      const expr = this.parseExpr();
      this.consume(TT.RPAREN);
      return expr;
    }
    throw Object.assign(
      new Error(`[Línea ${tok.line}] Expresión inesperada: '${tok.value}' (${tok.type})`),
      { line: tok.line }
    );
  }
}

// ============================================================
// FASE 3: ANÁLISIS SEMÁNTICO - TABLA DE SÍMBOLOS
// ============================================================
class SymbolTable {
  constructor() { this.scopes = [{}]; }
  push() { this.scopes.push({}); }
  pop() { this.scopes.pop(); }

  declare(name, type, line) {
    const scope = this.scopes[this.scopes.length - 1];
    if (scope[name])
      throw Object.assign(new Error(`Variable '${name}' ya declarada en este ámbito`), { line });
    scope[name] = { type, line };
    return scope[name];
  }

  lookup(name) {
    for (let i = this.scopes.length - 1; i >= 0; i--)
      if (this.scopes[i][name]) return this.scopes[i][name];
    return null;
  }

  getAll() {
    const result = {};
    for (const scope of this.scopes) Object.assign(result, scope);
    return result;
  }
}

class SemanticAnalyzer {
  constructor() { this.symbolTable = new SymbolTable(); this.errors = []; }

  err(msg, line) { this.errors.push({ msg, line }); }

  analyze(n) {
    if (!n) return null;
    switch (n.type) {
      case 'Program':    for (const s of n.body) this.analyze(s); return null;
      case 'Block':      return this.analyzeBlock(n);
      case 'VarDecl':    return this.analyzeVarDecl(n);
      case 'Assign':     return this.analyzeAssign(n);
      case 'Print':      this.analyze(n.expr); return null;
      case 'Read':
        if (!this.symbolTable.lookup(n.name)) this.err(`Variable '${n.name}' no declarada`, n.line);
        return null;
      case 'If':         return this.analyzeIf(n);
      case 'While':      this.analyze(n.condition); this.analyzeBlock(n.body); return null;
      case 'DoWhile':    this.analyzeBlock(n.body); this.analyze(n.condition); return null;
      case 'For':        return this.analyzeFor(n);
      case 'Switch':     return this.analyzeSwitch(n);
      case 'BinaryOp':   return this.analyzeBinaryOp(n);
      case 'UnaryOp':    return this.analyze(n.expr);
      case 'Literal':    return n.litType;
      case 'Identifier':
        const sym = this.symbolTable.lookup(n.name);
        if (!sym) { this.err(`Variable '${n.name}' no declarada`, n.line); return null; }
        return sym.type;
      default: return null;
    }
  }

  analyzeBlock(n) {
    this.symbolTable.push();
    for (const s of n.body) this.analyze(s);
    this.symbolTable.pop();
  }

  analyzeVarDecl(n) {
    try { this.symbolTable.declare(n.name, n.varType, n.line); }
    catch (e) { this.errors.push({ msg: e.message, line: n.line }); }
    if (n.init) {
      const t = this.analyze(n.init);
      if (t && !this.compatible(n.varType, t))
        this.err(`Tipo incompatible en '${n.name}': declarado '${n.varType}', asignado '${t}'`, n.line);
    }
  }

  analyzeAssign(n) {
    const sym = this.symbolTable.lookup(n.name);
    if (!sym) { this.err(`Variable '${n.name}' no declarada`, n.line); return; }
    const t = this.analyze(n.value);
    if (t && !this.compatible(sym.type, t))
      this.err(`Tipo incompatible en asignación a '${n.name}': esperado '${sym.type}', obtenido '${t}'`, n.line);
  }

  analyzeIf(n) {
    this.analyze(n.condition);
    this.analyzeBlock(n.thenBlock);
    if (n.elseBlock) this.analyzeBlock(n.elseBlock);
  }

  analyzeFor(n) {
    this.symbolTable.push();
    this.analyze(n.init);
    this.analyze(n.condition);
    this.analyze(n.update);
    for (const s of n.body.body) this.analyze(s);
    this.symbolTable.pop();
  }

  analyzeSwitch(n) {
    this.analyze(n.expr);
    for (const c of n.cases) {
      this.analyze(c.value);
      this.symbolTable.push();
      for (const s of c.body) this.analyze(s);
      this.symbolTable.pop();
    }
    if (n.defaultCase) {
      this.symbolTable.push();
      for (const s of n.defaultCase.body) this.analyze(s);
      this.symbolTable.pop();
    }
  }

  analyzeBinaryOp(n) {
    const l = this.analyze(n.left);
    const r = this.analyze(n.right);
    if (n.op === '+' && (l === 'cadena' || r === 'cadena')) return 'cadena';
    if (['+','-','*','/'].includes(n.op)) return (l === 'decimal' || r === 'decimal') ? 'decimal' : 'entero';
    if (['>','<','>=','<=','==','!=','&&','||'].includes(n.op)) return 'booleano';
    return null;
  }

  compatible(declared, assigned) {
    if (declared === assigned) return true;
    if (declared === 'decimal' && assigned === 'entero') return true;
    if (declared === 'cadena') return true;
    return false;
  }
}

// ============================================================
// FASE 4: CÓDIGO INTERMEDIO - CUÁDRUPLOS
// ============================================================
class ICGen {
  constructor() { this.quads = []; this.tc = 0; this.lc = 0; }
  tmp() { return `t${++this.tc}`; }
  lbl() { return `L${++this.lc}`; }
  emit(op, a1, a2, res) {
    this.quads.push({ op, a1: a1 ?? '-', a2: a2 ?? '-', res: res ?? '-' });
    return res;
  }

  gen(n) {
    if (!n) return null;
    switch (n.type) {
      case 'Program':    for (const s of n.body) this.gen(s); return null;
      case 'Block':      for (const s of n.body) this.gen(s); return null;
      case 'VarDecl':
        if (n.init) this.emit('=', this.gen(n.init), '-', n.name);
        else this.emit('DECL', n.varType, '-', n.name);
        return null;
      case 'Assign':     this.emit('=', this.gen(n.value), '-', n.name); return null;
      case 'Print':      this.emit('PRINT', this.gen(n.expr), '-', '-'); return null;
      case 'Read':       this.emit('READ', '-', '-', n.name); return null;
      case 'If':         return this.genIf(n);
      case 'While':      return this.genWhile(n);
      case 'DoWhile':    return this.genDoWhile(n);
      case 'For':        return this.genFor(n);
      case 'Switch':     return this.genSwitch(n);
      case 'BinaryOp':   { const t=this.tmp(); this.emit(n.op,this.gen(n.left),this.gen(n.right),t); return t; }
      case 'UnaryOp':    { const t=this.tmp(); this.emit('NEG',this.gen(n.expr),'-',t); return t; }
      case 'Literal':    return n.litType === 'cadena' ? JSON.stringify(n.value) : String(n.value);
      case 'Identifier': return n.name;
      default: return null;
    }
  }

  genIf(n) {
    const cond = this.gen(n.condition);
    const lElse = this.lbl(), lEnd = this.lbl();
    this.emit('IF_FALSE', cond, '-', lElse);
    for (const s of n.thenBlock.body) this.gen(s);
    this.emit('GOTO', '-', '-', lEnd);
    this.emit('LABEL', '-', '-', lElse);
    if (n.elseBlock) for (const s of n.elseBlock.body) this.gen(s);
    this.emit('LABEL', '-', '-', lEnd);
  }

  genWhile(n) {
    const lStart = this.lbl(), lEnd = this.lbl();
    this.emit('LABEL', '-', '-', lStart);
    const cond = this.gen(n.condition);
    this.emit('IF_FALSE', cond, '-', lEnd);
    for (const s of n.body.body) this.gen(s);
    this.emit('GOTO', '-', '-', lStart);
    this.emit('LABEL', '-', '-', lEnd);
  }

  genDoWhile(n) {
    const lStart = this.lbl();
    this.emit('LABEL', '-', '-', lStart);
    for (const s of n.body.body) this.gen(s);
    const cond = this.gen(n.condition);
    this.emit('IF_TRUE', cond, '-', lStart);
  }

  genFor(n) {
    this.gen(n.init);
    const lStart = this.lbl(), lEnd = this.lbl();
    this.emit('LABEL', '-', '-', lStart);
    const cond = this.gen(n.condition);
    this.emit('IF_FALSE', cond, '-', lEnd);
    for (const s of n.body.body) this.gen(s);
    this.gen(n.update);
    this.emit('GOTO', '-', '-', lStart);
    this.emit('LABEL', '-', '-', lEnd);
  }

  genSwitch(n) {
    const exprV = this.gen(n.expr);
    const lEnd = this.lbl();
    const cLabels = n.cases.map(() => this.lbl());
    const lDef = n.defaultCase ? this.lbl() : lEnd;
    for (let i = 0; i < n.cases.length; i++) {
      const cv = this.gen(n.cases[i].value);
      const t = this.tmp();
      this.emit('==', exprV, cv, t);
      this.emit('IF_TRUE', t, '-', cLabels[i]);
    }
    this.emit('GOTO', '-', '-', lDef);
    for (let i = 0; i < n.cases.length; i++) {
      this.emit('LABEL', '-', '-', cLabels[i]);
      for (const s of n.cases[i].body) this.gen(s);
      this.emit('GOTO', '-', '-', lEnd);
    }
    if (n.defaultCase) {
      this.emit('LABEL', '-', '-', lDef);
      for (const s of n.defaultCase.body) this.gen(s);
    }
    this.emit('LABEL', '-', '-', lEnd);
  }
}

// ============================================================
// FASE 5: GENERACIÓN DE CÓDIGO OBJETO (JavaScript)
// ============================================================
class CodeGen {
  constructor() { this.lines = []; this.ind = 0; }
  pad(extra = 0) { return '  '.repeat(this.ind + extra); }
  out(line) { this.lines.push(this.pad() + line); }

  gen(n) {
    if (!n) return '';
    switch (n.type) {
      case 'Program':    return this.genProgram(n);
      case 'VarDecl':    return this.genVarDecl(n);
      case 'Assign':     return `${n.name} = ${this.genExpr(n.value)};`;
      case 'Print':      return `_print(${this.genExpr(n.expr)});`;
      case 'Read':       return `${n.name} = await _ask("${n.name}");`;
      case 'If':         this.genIf(n); return '';
      case 'While':      this.genWhile(n); return '';
      case 'DoWhile':    this.genDoWhile(n); return '';
      case 'For':        this.genFor(n); return '';
      case 'Switch':     this.genSwitch(n); return '';
      default: return '';
    }
  }

  genExpr(n) {
    if (!n) return '';
    switch (n.type) {
      case 'Literal':    return n.litType === 'cadena' ? JSON.stringify(n.value) : String(n.value);
      case 'Identifier': return n.name;
      case 'BinaryOp':   return `(${this.genExpr(n.left)} ${n.op} ${this.genExpr(n.right)})`;
      case 'UnaryOp':    return `(${n.op}${this.genExpr(n.expr)})`;
      default: return '';
    }
  }

  genVarDecl(n) {
    const init = n.init ? ` = ${this.genExpr(n.init)}` : ' = undefined';
    return `let ${n.name}${init};`;
  }

  emitStmt(s) {
    const line = this.gen(s);
    if (line) this.out(line);
  }

  genIf(n) {
    this.out(`if (${this.genExpr(n.condition)}) {`);
    this.ind++;
    for (const s of n.thenBlock.body) this.emitStmt(s);
    this.ind--;
    if (n.elseBlock) {
      this.out('} else {');
      this.ind++;
      for (const s of n.elseBlock.body) this.emitStmt(s);
      this.ind--;
    }
    this.out('}');
  }

  genWhile(n) {
    this.out(`while (${this.genExpr(n.condition)}) {`);
    this.ind++;
    for (const s of n.body.body) this.emitStmt(s);
    this.ind--;
    this.out('}');
  }

  genDoWhile(n) {
    this.out('do {');
    this.ind++;
    for (const s of n.body.body) this.emitStmt(s);
    this.ind--;
    this.out(`} while (${this.genExpr(n.condition)});`);
  }

  genFor(n) {
    let initStr = '';
    if (n.init.type === 'VarDecl') {
      const iv = n.init.init ? this.genExpr(n.init.init) : 'undefined';
      initStr = `let ${n.init.name} = ${iv}`;
    } else {
      initStr = `${n.init.name} = ${this.genExpr(n.init.value)}`;
    }
    const condStr = this.genExpr(n.condition);
    const updStr = `${n.update.name} = ${this.genExpr(n.update.value)}`;
    this.out(`for (${initStr}; ${condStr}; ${updStr}) {`);
    this.ind++;
    for (const s of n.body.body) this.emitStmt(s);
    this.ind--;
    this.out('}');
  }

  genSwitch(n) {
    this.out(`switch (${this.genExpr(n.expr)}) {`);
    this.ind++;
    for (const c of n.cases) {
      this.out(`case ${this.genExpr(c.value)}:`);
      this.ind++;
      for (const s of c.body) this.emitStmt(s);
      this.out('break;');
      this.ind--;
    }
    if (n.defaultCase) {
      this.out('default:');
      this.ind++;
      for (const s of n.defaultCase.body) this.emitStmt(s);
      this.ind--;
    }
    this.ind--;
    this.out('}');
  }

  genProgram(n) {
    this.out("'use strict';");
    this.out("const readline = require('readline');");
    this.out("const _rl = readline.createInterface({ input: process.stdin, output: process.stdout });");
    this.out("function _print(v) { process.stdout.write(String(v) + '\\n'); }");
    this.out("function _ask(name) { return new Promise(r => _rl.question('Ingrese ' + name + ': ', r)); }");
    this.out("(async function main() {");
    this.ind++;
    for (const s of n.body) this.emitStmt(s);
    this.out("_rl.close();");
    this.ind--;
    this.out("})();");
    return this.lines.join('\n');
  }
}

// ============================================================
// UTILIDADES DE VISUALIZACIÓN
// ============================================================
function printAST(n, depth = 0) {
  if (!n || typeof n !== 'object') return;
  const pad = '  '.repeat(depth);
  if (!n.type) return;
  let desc = `${pad}[${n.type}]`;
  if (n.name !== undefined)    desc += ` name="${n.name}"`;
  if (n.varType !== undefined) desc += ` type="${n.varType}"`;
  if (n.op !== undefined)      desc += ` op="${n.op}"`;
  if (n.type === 'Literal')    desc += ` = ${JSON.stringify(n.value)} (${n.litType})`;
  if (n.line !== undefined)    desc += ` @L${n.line}`;
  console.log(desc);
  const SKIP = new Set(['type','name','varType','op','value','litType','line','col']);
  for (const [k, v] of Object.entries(n)) {
    if (SKIP.has(k) || v === null || v === undefined) continue;
    if (Array.isArray(v)) {
      if (v.length === 0) continue;
      console.log(pad + `  .${k}:`);
      for (const item of v) printAST(item, depth + 2);
    } else if (typeof v === 'object' && v.type) {
      console.log(pad + `  .${k}:`);
      printAST(v, depth + 2);
    }
  }
}

function banner(title) {
  const line = '═'.repeat(64);
  console.log('\n' + line);
  console.log('  ' + title);
  console.log(line);
}

// ============================================================
// PIPELINE PRINCIPAL
// ============================================================
function compilar() {
  // ── Leer fuente ──────────────────────────────────────────
  let source;
  try {
    source = fs.readFileSync('programa.txt', 'utf8');
  } catch (e) {
    console.error('ERROR: No se pudo abrir "programa.txt":', e.message);
    process.exit(1);
  }

  console.log('\n╔══════════════════════════════════════════════════════════════╗');
  console.log('║       COMPILADOR - LENGUAJE DE PROGRAMACIÓN EN ESPAÑOL       ║');
  console.log('╚══════════════════════════════════════════════════════════════╝');
  console.log('\nArchivo fuente: programa.txt\n');
  console.log('─'.repeat(64));
  console.log(source);
  console.log('─'.repeat(64));

  // ════════════════════════════════════════════════════════
  // FASE 1 — ANÁLISIS LÉXICO
  // ════════════════════════════════════════════════════════
  banner('FASE 1: ANÁLISIS LÉXICO — TOKENS');
  const lexer = new Lexer(source);
  const { tokens, errors: lexErrors } = lexer.tokenize();

  const nonEOF = tokens.filter(t => t.type !== TT.EOF);
  console.log(`Total tokens: ${nonEOF.length}\n`);
  const H1 = ' N°  │ TIPO                  │ VALOR                │ LÍN │ COL';
  console.log(H1);
  console.log('─'.repeat(H1.length));
  nonEOF.forEach((t, i) => {
    const n  = String(i+1).padStart(3);
    const tp = t.type.padEnd(21);
    const vl = String(t.value ?? '').substring(0, 20).padEnd(20);
    const li = String(t.line).padStart(3);
    const co = String(t.col).padStart(3);
    console.log(` ${n} │ ${tp} │ ${vl} │ ${li} │ ${co}`);
  });

  if (lexErrors.length > 0) {
    console.log('\n⚠ ERRORES LÉXICOS:');
    lexErrors.forEach(e => console.log(`  [Línea ${e.line}, Col ${e.col}] ${e.msg}`));
    console.log('\nCompilación detenida por errores léxicos.');
    process.exit(1);
  }
  console.log('\n✓ Análisis léxico completado sin errores.');

  // ════════════════════════════════════════════════════════
  // FASE 2 — ANÁLISIS SINTÁCTICO
  // ════════════════════════════════════════════════════════
  banner('FASE 2: ANÁLISIS SINTÁCTICO — ÁRBOL AST');
  const parser = new Parser(tokens);
  let ast;
  try { ast = parser.parseProgram(); }
  catch (e) { console.log('ERROR SINTÁCTICO:', e.message); process.exit(1); }

  if (parser.errors.length > 0) {
    console.log('⚠ ERRORES SINTÁCTICOS:');
    parser.errors.forEach(e => console.log('  ' + e.message));
    process.exit(1);
  }
  printAST(ast);
  console.log('\n✓ Análisis sintáctico completado sin errores.');

  // ════════════════════════════════════════════════════════
  // FASE 3 — ANÁLISIS SEMÁNTICO
  // ════════════════════════════════════════════════════════
  banner('FASE 3: ANÁLISIS SEMÁNTICO — TABLA DE SÍMBOLOS');
  const sem = new SemanticAnalyzer();
  sem.analyze(ast);

  const syms = sem.symbolTable.getAll();
  const H3 = ' VARIABLE             │ TIPO          │ LÍNEA';
  console.log(H3);
  console.log('─'.repeat(H3.length));
  for (const [name, info] of Object.entries(syms))
    console.log(` ${name.padEnd(20)} │ ${info.type.padEnd(13)} │ ${info.line}`);

  if (sem.errors.length > 0) {
    console.log('\n⚠ ERRORES SEMÁNTICOS:');
    sem.errors.forEach(e => console.log(`  [Línea ${e.line ?? '?'}] ${e.msg}`));
    process.exit(1);
  }
  console.log('\n✓ Análisis semántico completado sin errores.');

  // ════════════════════════════════════════════════════════
  // FASE 4 — CÓDIGO INTERMEDIO (CUÁDRUPLOS)
  // ════════════════════════════════════════════════════════
  banner('FASE 4: CÓDIGO INTERMEDIO — CUÁDRUPLOS');
  const icg = new ICGen();
  icg.gen(ast);

  const H4 = ' N°  │ OPERACIÓN        │ ARG1             │ ARG2   │ RESULTADO';
  console.log(H4);
  console.log('─'.repeat(H4.length));
  icg.quads.forEach((q, i) => {
    const n  = String(i+1).padStart(3);
    const op = q.op.padEnd(16);
    const a1 = String(q.a1).padEnd(16);
    const a2 = String(q.a2).padEnd(6);
    const rs = String(q.res);
    console.log(` ${n} │ ${op} │ ${a1} │ ${a2} │ ${rs}`);
  });
  console.log(`\nTotal cuádruplos: ${icg.quads.length}`);
  console.log('✓ Código intermedio generado.');

  // ════════════════════════════════════════════════════════
  // FASE 5 — GENERACIÓN DE CÓDIGO OBJETO
  // ════════════════════════════════════════════════════════
  banner('FASE 5: CÓDIGO OBJETO — JAVASCRIPT GENERADO');
  const cg = new CodeGen();
  const jsCode = cg.gen(ast);
  console.log(jsCode);
  fs.writeFileSync('programa_generado.js', jsCode, 'utf8');
  console.log('\n✓ Código objeto guardado en: programa_generado.js');

  // ════════════════════════════════════════════════════════
  // FASE 6 — EJECUCIÓN AUTOMÁTICA
  // ════════════════════════════════════════════════════════
  banner('FASE 6: EJECUCIÓN DEL CÓDIGO GENERADO');
  console.log('Ejecutando programa_generado.js...\n');
  console.log('─'.repeat(64));

  const { spawnSync } = require('child_process');
  const result = spawnSync('node', ['programa_generado.js'], {
    input: '\n\n\n\n\n',
    timeout: 15000,
    encoding: 'utf8',
    cwd: process.cwd()
  });

  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr && result.stderr.trim())
    console.error('\n[STDERR]:', result.stderr.trim());
  if (result.error)
    console.error('\n[ERROR AL EJECUTAR]:', result.error.message);

  console.log('─'.repeat(64));
  console.log('\n✓ Compilación y ejecución completadas exitosamente.');
  console.log('\nResumen de fases:');
  console.log('  1. Análisis Léxico    → ' + nonEOF.length + ' tokens generados');
  console.log('  2. Análisis Sintáctico → AST construido');
  console.log('  3. Análisis Semántico  → ' + Object.keys(syms).length + ' símbolos validados');
  console.log('  4. Código Intermedio   → ' + icg.quads.length + ' cuádruplos generados');
  console.log('  5. Código Objeto       → programa_generado.js');
  console.log('  6. Ejecución           → completada');
}

compilar();
