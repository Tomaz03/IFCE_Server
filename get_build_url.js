const { execSync } = require('child_process');

try {
    const output = execSync('npx eas-cli build:list --platform android --limit 1 --json --non-interactive', { encoding: 'utf8' });
    const builds = JSON.parse(output);
    if (builds.length > 0) {
        const build = builds[0];
        console.log('Build ID:', build.id);
        console.log('Status:', build.status);
        if (build.artifacts && build.artifacts.buildUrl) {
            console.log('Artifact URL:', build.artifacts.buildUrl);
        } else {
            console.log('Artifact URL not found in JSON');
        }
    } else {
        console.log('No builds found');
    }
} catch (err) {
    console.error('Error executing EAS command:', err.message);
    if (err.stdout) console.log('STDOUT:', err.stdout);
    if (err.stderr) console.log('STDERR:', err.stderr);
}
