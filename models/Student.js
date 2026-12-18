const { ObjectId } = require('mongodb');
const Ajv = require('ajv');

const ajv = new Ajv({ allErrors: true });

const studentSchema = {
    type: 'object',
    properties: {
        name: { type: 'string', minLength: 2 },
        group_name: { type: 'string', pattern: '^[0-9]{3}$' },
        score: { type: 'number', minimum: 0, maximum: 100 }
    },
    required: ['name', 'group_name', 'score'],
    additionalProperties: false
};

const validateSchema = ajv.compile(studentSchema);

class Student {
    static validate(data) {
        const prepared = {
            name: data.name,
            group_name: data.group_name === undefined
                ? undefined
                : String(data.group_name),
            score: data.score === undefined
                ? undefined
                : Number(data.score)
        };

        const valid = validateSchema(prepared);

        return valid
            ? []
            : validateSchema.errors.map(error =>
                `${error.instancePath || 'Данные'}: ${error.message}`
            );
    }

    static prepare(data) {
        const prepared = {
            name: typeof data.name === 'string' ? data.name.trim() : data.name,
            group_name: data.group_name === undefined
                ? undefined
                : String(data.group_name),
            score: data.score === undefined ? undefined : Number(data.score)
        };

        const errors = this.validate(prepared);

        if (errors.length) {
            throw new Error(errors.join('; '));
        }

        return {
            ...prepared,
            createdAt: new Date(),
            updatedAt: new Date()
        };
    }

    static isValidId(id) {
        return ObjectId.isValid(id);
    }
}

module.exports = Student;
