const { execSync } = require('child_process');

try {
    const output = execSync('npx eas-cli build:list --platform android --limit 1 --json --non-interactive', { encoding: 'utf8', cwd: 'c:/Users/eftom/Documents/App IFCE' });
    const builds = JSON.parse(output);
    if (builds.length > 0) {
        const build = builds[0];
        console.log('--- Build Info ---');
        console.log('ID:', build.id);
        console.log('Status:', build.status);
        console.log('Build Details Page:', `https://expo.dev/accounts/${build.project.ownerAccount.name}/projects/${build.project.name}/builds/${build.id}`);
        if (build.artifacts && build.artifacts.buildUrl) {
            console.log('Artifact URL:', build.artifacts.buildUrl);
        }
        console.log('--- Full Artifacts Object ---');
        console.log(JSON.stringify(build.artifacts, null, 2));
    } else {
        console.log('No builds found');
    }
} catch (err) {
    console.error('Error:', err.message);
}
