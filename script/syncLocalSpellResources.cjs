const fs = require('node:fs/promises');
const path = require('node:path');

const projectRoot = path.resolve(__dirname, '..');
const resourcesRoot = path.resolve(projectRoot, '..', 'Gearfu-resources');
const destinationRoot = path.join(projectRoot, '.local-resources');
const resourceFiles = ['sorts_1.91.json.gz', 'sortsLevel.json.gz'];

async function syncLocalSpellResources() {
    await fs.mkdir(destinationRoot, { recursive: true });

    for (const fileName of resourceFiles) {
        const source = path.join(resourcesRoot, fileName);
        const destination = path.join(destinationRoot, fileName);
        await fs.copyFile(source, destination);
    }

    console.log(`Copied local spell resources from ${resourcesRoot}`);
}

syncLocalSpellResources().catch(error => {
    console.error('Unable to prepare local spell resources:', error);
    process.exitCode = 1;
});
