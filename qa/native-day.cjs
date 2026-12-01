// Advance the real workshop clock without waiting for a full working day.
module.exports=async function nextWorkshopDay(page){
 if(await page.locator('#accounts').isVisible())await page.locator('#account-close').click();
 if(await page.locator('#title-view').isVisible()){
  await page.locator('[data-act=new]').click();
  if(await page.locator('#new-form').isVisible())await page.locator('#new-form button').click();
  if(await page.locator('#found-view').isVisible())await page.locator('[data-act=rent-first]').first().click();
 }
 await page.evaluate(()=>{
  const day=sameDay(g.t);
  while(sameDay(g.t)===day)step(g,.5);
  render(true);autosave();
 });
};
