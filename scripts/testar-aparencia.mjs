import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
const b=await chromium.launch({executablePath:process.env.TIGRAO_CHROMIUM,args:['--no-sandbox','--disable-dev-shm-usage']});
const base=process.env.TIGRAO_TEST_URL || 'http://127.0.0.1:8175/';
const context=await b.newContext({viewport:{width:320,height:850},colorScheme:'light'});
const pg=await context.newPage();
const errors=[]; pg.on('pageerror',e=>errors.push(e.message));
const set=()=>pg.getByRole('button',{name:/Ajustes/}).click();
const pick=async s=>{await pg.getByTestId('ajustes-tema').getByText(s,{exact:true}).click();assert(await pg.getByRole('radio',{name:s,exact:true}).isChecked());};
async function check(theme,bg){
  await pg.locator('html[data-tema="'+theme+'"]').waitFor({state:'attached',timeout:3000});
  assert.equal(await pg.locator('body').evaluate(el=>getComputedStyle(el).backgroundColor),bg);
  assert(await pg.evaluate(()=> document.documentElement.scrollWidth<=innerWidth));
}
try {
await pg.goto(base);
await check('claro','rgb(234, 240, 249)');
await pg.getByTestId('materia-fisica').click();await set();
assert(await pg.getByRole('radio',{name:'Seguir o sistema',exact:true}).isChecked());
const old=await pg.evaluate(()=>localStorage.getItem('tigrao-enem-fisica-v1'));
await pick('Escuro');await check('escuro','rgb(15, 23, 40)');
assert.equal(await pg.evaluate(()=>localStorage.getItem('tigrao-enem-fisica-v1')),old);
await pg.reload();await check('escuro','rgb(15, 23, 40)');
await set();assert(await pg.getByRole('radio',{name:'Escuro',exact:true}).isChecked());
await pick('Claro');await pg.emulateMedia({colorScheme:'dark'});await check('claro','rgb(234, 240, 249)');
await pick('Seguir o sistema');await check('escuro','rgb(15, 23, 40)');
await pg.emulateMedia({colorScheme:'light'});await check('claro','rgb(234, 240, 249)');
const other=await pg.context().newPage();await other.goto(base);await other.getByRole('button',{name:/Ajustes/}).click();
await other.getByTestId('ajustes-tema').getByText('Escuro',{exact:true}).click();
await check('escuro','rgb(15, 23, 40)');assert(await pg.getByRole('radio',{name:'Escuro',exact:true}).isChecked());
assert.deepEqual(errors,[]);
console.log('APROVADO: Claro, Escuro, preferência do sistema, mudança do sistema, recarga, duas abas, 320px e progresso intacto.');
} finally {await b.close();}
