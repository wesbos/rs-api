/**
 * Example usage of the Riverside API client
 */

import path from 'node:path';
import { getClient } from './client.ts';
import { writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';

async function main() {
  const client = await getClient();

  // Example: Get projects for a studio
  const studioSlug = process.env.RIVERSIDE_STUDIO ?? 'syntax-fm';
  console.log(`\n📁 Fetching projects for studio: ${studioSlug}`);

  try {
    const projectsResponse = await client.getProjects(studioSlug, {
      limit: 10,
      sortBy: 'createdAt',
      orderBy: 'desc',
    });

    console.log(`Found ${projectsResponse.total} projects (showing ${projectsResponse.projects.length}):\n Here are the last three!`);

    for (const project of projectsResponse.projects.slice(0, 3)) {
      console.log(`  📂 ${project.title}`);
      console.log(`     ID: ${project._id}`);
      console.log(`     Takes: ${project.takesCount} | Clips: ${project.clipsCount}`);
      console.log(`     Created: ${project.createdAt}`);
      console.log('');
    }

    // Example: Let's get the recent takes for all of syntax-fm
    console.log("Getting recent takes for syntax-fm");

    const recentTakes = await client.getRecentTakes("62600fc694e23b000cbd2444");

    for (const take of recentTakes.takes) {
      console.log(`${take.name} - ${take.project.title}`);
      console.log(`Duration: ${Math.round(take.duration / 60)} minutes`);
      console.log(
        `Status: ${take.status}, Transcription: ${take.transcriptionStatus}\n\n `
      );
    }

    console.log(
      `Page ${recentTakes.pagination.page + 1} of ${
        recentTakes.pagination.totalPages
      }`
    );

    // Example: Let's get the download URLS for the most recent project. A project can contain many takes (see above) but I dont know if there is a way to query the take directly, so we query the project for all of it's takes
    const projectTakes = await client.getProjectTakes(
      "6942e6cb29bbc1aad595219a",
      { limit: 5 }
    );

    for (const take of projectTakes.takes) {
      console.log(`\n\nTake: ${take.name}`);
      console.log(`Duration: ${Math.round(take.duration / 60)} minutes`);
      console.log(`Recordings: ${take.recordings.length} tracks`);

      for (const recording of take.recordings) {
        console.log(`  - ${recording.speakerName} (${recording.kind})`);
        console.log(`    Files: ${recording.files.length}`);
        for (const file of recording.files) {
          console.log(`      ${file.type}: ${file.downloadUrl}`);
        }

        // We also want to download the video file and save it to the local filesystem Here are a few we might want to use in the filename:
        const video = recording.files.find(file => file.type === 'video');
        // download to the downloads folder
        const filename = `${recording.speakerName}-${take._id}-${recording.kind}-${video.type}.mp4`;
        const downloadPath = path.join(process.cwd(), 'downloads', filename);
        console.log(`Downloading video to: ${downloadPath}`);

        // if the file already exists, skip
        if (existsSync(downloadPath)) {
          console.log(`  - Video already exists, skipping download: ${downloadPath}`);
          continue;
        }

        // fetch and save the video file
        const videoResponse = await client.fetchAsset(
          `${client.baseUrl}${video.downloadUrl}`
        );
        const videoBuffer = await videoResponse.arrayBuffer();
        await writeFile(downloadPath, Buffer.from(videoBuffer));
      }
    }

  } catch (error) {
    console.error('❌ Error:', error);
  }

  // Show auth status
  console.log('\n📊 Auth Status:');
  const finalStatus = client.getAuthStatus();
  console.log(`  Authenticated: ${finalStatus.isAuthenticated}`);
  console.log(`  Access Token Expires: ${finalStatus.accessTokenExpiration}`);
  console.log(`  Refresh Token Expires: ${finalStatus.refreshTokenExpiration}`);
}

main().catch(console.error);
