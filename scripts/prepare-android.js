const fs = require('fs');
const path = require('path');

const wrapperPath = path.join(__dirname, '..', 'android', 'gradle', 'wrapper', 'gradle-wrapper.properties');
let wrapper = fs.readFileSync(wrapperPath, 'utf8');
wrapper = wrapper.replace(/gradle-[0-9.]+-bin\.zip/, 'gradle-8.13-bin.zip');
fs.writeFileSync(wrapperPath, wrapper);

const propertiesPath = path.join(__dirname, '..', 'android', 'gradle.properties');
let properties = fs.readFileSync(propertiesPath, 'utf8');
const javaHome = 'org.gradle.java.home=C:/Users/avlaj/.jdks/ms-21.0.12.1';
if (!properties.includes('org.gradle.java.home=')) {
  properties += `\n${javaHome}\n`;
}
fs.writeFileSync(propertiesPath, properties);
