const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
test('integrated current-main contributor documents remain linked and public credit uses selected alias',()=>{
 const readme=fs.readFileSync('README.md','utf8'),license=fs.readFileSync('LICENSE.md','utf8'),cla=fs.readFileSync('CONTRIBUTOR_AGREEMENT.md','utf8'),contrib=fs.readFileSync('CONTRIBUTING.md','utf8');
 assert.match(readme,/Atlas Indeed \(@atlasindeed\)/);assert.match(license,/PolyForm Noncommercial License 1\.0\.0/);assert.match(cla,/Individual Contributor License Agreement/);assert.match(cla,/Atlas Indeed/);
 assert.match(contrib,/voluntary/);assert.match(contrib,/CONTRIBUTOR_AGREEMENT\.md/);
 for(const f of ['LICENSE.md','CONTRIBUTING.md','CONTRIBUTOR_AGREEMENT.md','docs/recursive-development-audit.svg','docs/development-work-index.md']){assert.ok(fs.existsSync(f));assert.ok(readme.includes(f));}
 assert.equal(fs.existsSync('GOVERNANCE.md'),false);assert.doesNotMatch(readme,/GOVERNANCE\.md/);
});
