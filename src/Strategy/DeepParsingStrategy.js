const Tag = require("../Tag");

class DeepParsingStrategy {
    parse(page) {
        let opened = false;
        let tag = null;
        const wrapperStack = [];
        const nestedStack = [];

        const stringBuffer = [];
        let chars = [];

        for (let i = 0; i < page.length; i++) {
            if (page[i] === '\n') {
                continue;
            }

            const char = page[i];
            chars.push(char);


            if (char === '>' && !opened) {
                const chunk = chars.join('');

                if (chunk[chunk.length - 2] === '=') {
                    continue;
                }

                if (wrapperStack.length) {
                    const wrapper = wrapperStack.pop();

                    if (chunk.endsWith('</' + wrapper + '>')) {
                        stringBuffer.push(chunk.trim());
                        chars = [];
                        continue;
                    }
                    else {
                        wrapperStack.push(wrapper);
                    }
                }

                tag = Tag.getNameFromString(chunk);

                if (!tag || Tag.isTextual(tag)) {
                    continue;
                }

                if (Tag.isSingle(tag) || Tag.isWrapper(tag) || Tag.isComment(tag)) {
                    stringBuffer.push(chunk.trim());

                    if (Tag.isWrapper(tag)) {
                        wrapperStack.push(tag);
                    }

                    tag = null;
                    chars = [];
                }
                else {
                    opened = true;
                    if (Tag.isNested(tag)) {
                        nestedStack.push(tag);
                    }
                }

                continue;
            }
            //todo: solve closed div tags attaching problem
            if (char === '>' && opened && tag) {
                const chunk = chars.join('');

                if (chunk[chunk.length - 2] === '=') {
                    continue;
                }

                if (chunk.endsWith('</' + tag + '>')) {

                    tag = null;
                    opened = false;
                    stringBuffer.push(chunk.trim());
                    chars = [];
                    continue;
                }

                let i = chunk.length - 1;
                while (chunk[i] !== '<') {
                    i--;
                }

                const lastTag = Tag.getNameFromString(chunk.slice(i))
                if (!lastTag || Tag.isTextual(lastTag)) {
                    continue;
                }

                if (lastTag) {
                    if (lastTag !== tag) {
                        tag = lastTag;
                    }

                    stringBuffer.push(chunk.slice(0, i).trim());
                    chars = chunk.slice(i).split('');
                }
            }
        }

        return stringBuffer;
    }
}

module.exports = DeepParsingStrategy;