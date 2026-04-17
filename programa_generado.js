'use strict';
const readline = require('readline');
const _rl = readline.createInterface({ input: process.stdin, output: process.stdout });
function _print(v) { process.stdout.write(String(v) + '\n'); }
function _ask(name) { return new Promise(r => _rl.question('Ingrese ' + name + ': ', r)); }
(async function main() {
  let x = undefined;
  let y = undefined;
  let resultado = undefined;
  let precio = undefined;
  let mensaje = undefined;
  x = 10;
  y = 3;
  precio = 9.99;
  mensaje = "Hola";
  _print("=== Variables inicializadas ===");
  _print(x);
  _print(y);
  _print(precio);
  resultado = (x + (y * 2));
  _print("Resultado (x + y * 2):");
  _print(resultado);
  resultado = ((x - y) * 2);
  _print("Resultado ((x - y) * 2):");
  _print(resultado);
  _print("=== Condicional si-sino ===");
  if ((x > y)) {
    _print("x es mayor que y");
  } else {
    _print("y es mayor o igual a x");
  }
  if ((x == 10)) {
    _print("x vale exactamente 10");
  }
  _print("=== Ciclo mientras ===");
  let i = undefined;
  i = 0;
  while ((i < 4)) {
    _print(i);
    i = (i + 1);
  }
  _print("=== Ciclo hacer-mientras ===");
  let cuenta = undefined;
  cuenta = 3;
  do {
    _print(("cuenta = " + cuenta));
    cuenta = (cuenta - 1);
  } while ((cuenta > 0));
  _print("=== Ciclo para ===");
  for (let j = 1; (j < 5); j = (j + 1)) {
    _print(("iteracion: " + j));
  }
  _print("=== Cambiar-caso ===");
  let opcion = undefined;
  opcion = 2;
  switch (opcion) {
    case 1:
      _print("seleccionaste uno");
      break;
    case 2:
      _print("seleccionaste dos");
      break;
    case 3:
      _print("seleccionaste tres");
      break;
    default:
      _print("opcion no reconocida");
  }
  _print("=== Cadenas ===");
  let saludo = undefined;
  saludo = "Mundo";
  _print((((mensaje + " ") + saludo) + "!"));
  _rl.close();
})();