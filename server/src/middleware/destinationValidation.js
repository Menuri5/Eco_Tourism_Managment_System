
const hasField = (body, field) =>
    Object.prototype.hasOwnProperty.call(body, field);

const isNonEmptyString = (value) =>
    typeof value === 'string' &&
    value.trim().length > 0;

const isValidCategoryId = (value) => {
    if (
        typeof value !== 'number' &&
        !(typeof value === 'string' && /^\d+$/.test(value))
    ) {
        return false;
    }

    const id = Number(value);

    return Number.isSafeInteger(id) && id > 0;
};

const isValidPrice = (value) => {
    if (
        typeof value !== 'number' &&
        !(typeof value === 'string' &&
            /^(?:\d+(?:\.\d*)?|\.\d+)$/.test(value.trim()))
    ) {
        return false;
    }

    const price = Number(value);

    return Number.isFinite(price) && price >= 0;
};

const isValidImage = (value) => {
    if (typeof value !== 'string') return false;

    const image = value.trim();

    if (image.startsWith('/images/')) {
        const filename = image.slice('/images/'.length);

        return (
            filename.length > 0 &&
            filename !== '.' &&
            filename !== '..' &&
            !/[/\\?#%]/.test(filename)
        );
    }

    if (!/^https?:\/\//i.test(image)) {
        return false;
    }

    try {
        const url = new URL(image);

        return (
            ['http:', 'https:'].includes(url.protocol) &&
            Boolean(url.hostname) &&
            !url.username &&
            !url.password
        );
    } catch {
        return false;
    }
};

const validateDestination = (req, res, next) => {
    const body = req.body;

    if (
        !body ||
        typeof body !== 'object' ||
        Array.isArray(body)
    ) {
        return res.status(400).json({
            error: 'Invalid destination data.',
        });
    }

    const isCreate = req.method === 'POST';

    // Name
    if (
        (isCreate || hasField(body, 'name')) &&
        !isNonEmptyString(body.name)
    ) {
        return res.status(400).json({
            error: 'Destination name is required.',
        });
    }

    // Category ID
    if (
        (isCreate || hasField(body, 'category_id')) &&
        !isValidCategoryId(body.category_id)
    ) {
        return res.status(400).json({
            error: 'A valid category_id is required.',
        });
    }

    // Location
    if (
        hasField(body, 'location') &&
        !isNonEmptyString(body.location)
    ) {
        return res.status(400).json({
            error: 'Destination location cannot be empty.',
        });
    }

    // Price
    if (
        hasField(body, 'price') &&
        !isValidPrice(body.price)
    ) {
        return res.status(400).json({
            error: 'Price must be a valid non-negative number.',
        });
    }

    // Description
    if (
        hasField(body, 'description') &&
        !isNonEmptyString(body.description)
    ) {
        return res.status(400).json({
            error: 'Destination description cannot be empty.',
        });
    }

    // Highlights
    if (hasField(body, 'highlights')) {
        if (
            !Array.isArray(body.highlights) ||
            body.highlights.length === 0 ||
            !body.highlights.every(isNonEmptyString)
        ) {
            return res.status(400).json({
                error: 'Highlights must contain valid text items.',
            });
        }
    }

    // Primary image: allow empty string to clear image
    if (
        hasField(body, 'image_url') &&
        body.image_url !== '' &&
        !isValidImage(body.image_url)
    ) {
        return res.status(400).json({
            error: 'Invalid primary image URL or local image path.',
        });
    }

    // Gallery images
    if (hasField(body, 'images')) {
        if (
            !Array.isArray(body.images) ||
            !body.images.every(isValidImage)
        ) {
            return res.status(400).json({
                error: 'Gallery contains an invalid image path or URL.',
            });
        }
    }

    next();
};

module.exports = { validateDestination };
