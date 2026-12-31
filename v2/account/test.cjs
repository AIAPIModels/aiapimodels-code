const {test}=require("node:test"), assert=require("node:assert/strict");
const {profile,menuItems}=require("../ui/profile.cjs");
const fs=require("node:fs"),vm=require("node:vm");
const jsx=(type,props)=>({type,...props});
const row=auth=>vm.runInNewContext(fs.readFileSync(__dirname+"/widget.js","utf8")+"\nAimAccountRow()",{Q:{jsx,jsxs:jsx},window:{aimAccount:{profile:profile(auth)}}});
test("profile exposes only display fields",()=>assert.deepEqual(profile({name:"小明",balance:0,secret:"fake"}),{name:"小明",balance:0}));
test("account row supports Unicode, zero balance and preview",()=>{
 assert.equal(row({name:"小明",balance:0}).children[0].children,"小");
 assert.equal(row({name:"alice",balance:0}).children[0].children,"A");
 assert.equal(row({name:"小明",balance:0}).children[1].children[1].children,"登录时余额 $0.00");
 assert.equal(row(null).children[1].children[0].children,"预览用户");
});
test("menu opens only six fixed official console destinations",()=>{
 const links=[];for(const item of menuItems(url=>links.push(url)))item.click();
 assert.deepEqual(links,["overview","credits","usage","records","keys","security"].map(tab=>"https://www.aiapimodels.com/console#"+tab));
});
