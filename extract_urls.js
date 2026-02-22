const fs = require('fs');
const data = JSON.parse(fs.readFileSync('build_info.json', 'utf8'));
if (data.length > 0) {
    const build = data[0];
    const dashboard = `https://expo.dev/accounts/${build.project.ownerAccount.name}/projects/${build.project.name}/builds/${build.id}`;
    const direct = build.artifacts ? build.artifacts.buildUrl : 'Not found';
    console.log('--- DASHBOARD URL ---');
    console.log(dashboard);
    console.log('--- DIRECT APK URL ---');
    console.log(direct);
} else {
    console.log('No build data found');
}
